window.addEventListener('DOMContentLoaded', function() {
    enableDrag();
    enableAreaSelect();
});

var NODE_SELECTOR = 'p.process, li.d, div.endflow, .proc-doc, .proc-file, .proc-db';

function enableDrag() {
    document.querySelectorAll(NODE_SELECTOR).forEach(function(el) {
        makeDraggable(el.closest('li'));
    });
}

// ---- Selection ----------------------------------------------------------
// Drag on empty space draws a box; nodes whose centre falls inside it are
// selected. Dragging any selected node moves the whole selection.
// Shift+click toggles one node, Esc clears, arrow keys nudge (Shift = 10x).

var selectedNodes = [];

// Tell flowstyle.js that the layout changed (it records undo history).
function fireChange(kind) {
    document.dispatchEvent(new CustomEvent('fs:change', { detail: { kind: kind } }));
}

function nodeVisual(li) {
    if (li.classList.contains('d')) return li.querySelector('.diamond') || li;
    return li.querySelector(NODE_SELECTOR) || li;
}

function setSelected(list) {
    selectedNodes.forEach(function(li) { li.classList.remove('selected'); });
    selectedNodes = list;
    selectedNodes.forEach(function(li) { li.classList.add('selected'); });
}

function toggleSelected(li) {
    if (selectedNodes.indexOf(li) >= 0) {
        setSelected(selectedNodes.filter(function(n) { return n !== li; }));
    } else {
        setSelected(selectedNodes.concat([li]));
    }
}

window._clearSelection = function() { setSelected([]); };
window._getSelection = function() { return selectedNodes.slice(); };

function ensureAbsolute(el) {
    if (getComputedStyle(el).position !== 'absolute') {
        var savedLeft = el.offsetLeft;
        var savedTop = el.offsetTop;
        el.style.position = 'absolute';
        el.style.left = savedLeft + 'px';
        el.style.top = savedTop + 'px';
    }
}

function enableAreaSelect() {
    var box = document.createElement('div');
    box.id = 'select-box';
    document.body.appendChild(box);

    var sx, sy, active = false, additive = false, base = [];

    document.addEventListener('pointerdown', function(e) {
        if (e.button !== 0 || document.body.dataset.mode === 'connect') return;
        var t = e.target;
        if (t.closest('[data-draggable]') || t.closest('.toolbar') || t.closest('.sheet-tabs') || t.closest('.sidebar') || t.closest('.color-pop') ||
            t.closest('.modal') || t.tagName === 'INPUT' || t.tagName === 'BUTTON' ||
            t.tagName === 'A' || t.isContentEditable) return;

        active = true;
        additive = e.shiftKey;
        base = additive ? selectedNodes.slice() : [];
        if (!additive) setSelected([]);
        sx = e.clientX; sy = e.clientY;
        box.style.left = sx + 'px';
        box.style.top = sy + 'px';
        box.style.width = '0px';
        box.style.height = '0px';
        box.style.display = 'block';
        e.preventDefault();   // no text selection while dragging the box
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    });

    document.addEventListener('pointermove', function(e) {
        if (!active) return;
        var l = Math.min(sx, e.clientX), t = Math.min(sy, e.clientY);
        var r = Math.max(sx, e.clientX), b = Math.max(sy, e.clientY);
        box.style.left = l + 'px';
        box.style.top = t + 'px';
        box.style.width = (r - l) + 'px';
        box.style.height = (b - t) + 'px';

        var hit = [];
        document.querySelectorAll('#main [data-draggable]').forEach(function(li) {
            var rc = nodeVisual(li).getBoundingClientRect();
            var cx = (rc.left + rc.right) / 2, cy = (rc.top + rc.bottom) / 2;
            if (cx >= l && cx <= r && cy >= t && cy <= b && base.indexOf(li) < 0) hit.push(li);
        });
        setSelected(base.concat(hit));
    });

    function end() {
        if (!active) return;
        active = false;
        box.style.display = 'none';
    }
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);

    document.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
        if (e.key === 'Escape') { setSelected([]); return; }
        var step = e.shiftKey ? 10 : 1;
        var d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        if (!d || !selectedNodes.length) return;
        e.preventDefault();
        selectedNodes.forEach(function(li) {
            ensureAbsolute(li);
            li.style.left = ((parseFloat(li.style.left) || 0) + d[0]) + 'px';
            li.style.top = ((parseFloat(li.style.top) || 0) + d[1]) + 'px';
            li.dataset.fsMoved = '1';
        });
        fireChange('nudge');
    });
}

// ---- Dragging -----------------------------------------------------------

function makeDraggable(el) {
    if (!el || el.dataset.draggable) return;
    el.dataset.draggable = 'true';
    el.style.cursor = 'grab';

    var startX, startY, group = [], didMove, toggled;

    el.addEventListener('pointerdown', function(e) {
        if (document.body.dataset.mode === 'connect') return;
        if (e.target.closest('.modal') || e.target.tagName === 'INPUT' || e.target.isContentEditable) return;

        toggled = false;
        if (e.shiftKey) {
            toggleSelected(el);
            toggled = true;
        } else if (selectedNodes.indexOf(el) < 0) {
            setSelected([el]);   // a click selects the node, like a cell in Excel
        }

        // Move the whole selection when grabbing one of its nodes.
        var members = selectedNodes.indexOf(el) >= 0 ? selectedNodes : [el];
        group = members.map(function(n) {
            ensureAbsolute(n);
            return { el: n, left: parseFloat(n.style.left) || 0, top: parseFloat(n.style.top) || 0 };
        });

        didMove = false;
        startX = e.clientX;
        startY = e.clientY;
        el.setPointerCapture(e.pointerId);
        el.style.cursor = 'grabbing';
        group.forEach(function(g) { g.el.style.zIndex = '999'; });
    });

    el.addEventListener('pointermove', function(e) {
        if (!el.hasPointerCapture(e.pointerId)) return;
        var sc = window._chartScale || 1;
        var dx = (e.clientX - startX) / sc;
        var dy = (e.clientY - startY) / sc;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) didMove = true;
        group.forEach(function(g) {
            g.el.style.left = (g.left + dx) + 'px';
            g.el.style.top = (g.top + dy) + 'px';
        });
    });

    el.addEventListener('pointerup', function() {
        el.style.cursor = 'grab';
        group.forEach(function(g) {
            g.el.style.zIndex = '';
            if (didMove) g.el.dataset.fsMoved = '1';   // saved by flowstyle.js
        });
        if (didMove) fireChange('move');
        // A click (no drag) inside a multi-selection selects just that node.
        else if (!toggled && selectedNodes.length > 1 && selectedNodes.indexOf(el) >= 0) setSelected([el]);
    });

    // Block modal click handler from firing after a drag or a shift-toggle
    el.addEventListener('click', function(e) {
        if (didMove || toggled) {
            e.stopImmediatePropagation();
            didMove = false;
            toggled = false;
        }
    }, true);
}
