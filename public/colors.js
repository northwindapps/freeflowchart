// Fill and text colour buttons on the chart toolbar, like Excel's
// Fill Color / Font Color: the main button applies the last colour, the ▾
// opens a palette. Colours go into the .flowstyle file (FlowStyle.setNodeStyle).
(function () {
    var PALETTE = [
        // light fills
        '#ffffff', '#f2f2f2', '#fde2e1', '#fde9d9', '#fff2cc', '#ffffcc', '#e2efda', '#ddf4fb', '#ddebf7', '#e9dcf3',
        // strong colours
        '#000000', '#7f7f7f', '#c00000', '#ff0000', '#ffc000', '#ffff00', '#00b050', '#00b0f0', '#0070c0', '#7030a0'
    ];
    var TOOLS = {
        fill: { prop: 'fill', label: 'Fill color', last: '#fff2cc' },
        text: { prop: 'text', label: 'Text color', last: '#c00000' }
    };
    var LAST_KEY = 'fsLastColors';

    window.addEventListener('DOMContentLoaded', function () {
        if (!document.getElementById('btn-fill') || !window.FlowStyle) return;
        try {
            var saved = JSON.parse(localStorage.getItem(LAST_KEY)) || {};
            Object.keys(TOOLS).forEach(function (k) { if (saved[k]) TOOLS[k].last = saved[k]; });
        } catch (e) { /* ignore */ }

        var pop = buildPopover();
        document.body.appendChild(pop);
        var openFor = null;

        Object.keys(TOOLS).forEach(function (k) {
            showSwatch(k);
            document.getElementById('btn-' + k).addEventListener('click', function () { applyColor(k, TOOLS[k].last); });
            document.getElementById('btn-' + k + '-menu').addEventListener('click', function (e) {
                e.stopPropagation();
                if (openFor === k) { close(); return; }
                openFor = k;
                pop.querySelector('.cp-title').textContent = TOOLS[k].label;
                pop.querySelector('.cp-none').textContent = k === 'fill' ? 'No fill' : 'Automatic';
                var r = this.parentNode.getBoundingClientRect();
                pop.style.left = r.left + 'px';
                pop.style.top = (r.bottom + 4) + 'px';
                pop.style.display = 'block';
            });
        });

        pop.addEventListener('click', function (e) {
            var t = e.target;
            if (t.dataset.color) { applyColor(openFor, t.dataset.color); close(); }
            else if (t.classList.contains('cp-none')) { applyColor(openFor, null); close(); }
        });
        var custom = pop.querySelector('.cp-custom input');
        custom.addEventListener('change', function () { applyColor(openFor, this.value); close(); });

        document.addEventListener('pointerdown', function (e) {
            if (openFor && !pop.contains(e.target)) close();
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

        function close() { pop.style.display = 'none'; openFor = null; }
    });

    function applyColor(kind, color) {
        var sel = window._getSelection ? window._getSelection() : [];
        if (!sel.length) { FlowStyle.status('Select elements first: click one, or drag a box around several'); return; }
        if (color) {
            TOOLS[kind].last = color;
            showSwatch(kind);
            var save = {};
            Object.keys(TOOLS).forEach(function (k) { save[k] = TOOLS[k].last; });
            localStorage.setItem(LAST_KEY, JSON.stringify(save));
        }
        FlowStyle.setNodeStyle(sel, TOOLS[kind].prop, color);
    }

    function showSwatch(kind) {
        document.getElementById(kind + '-swatch').style.background = TOOLS[kind].last;
    }

    function buildPopover() {
        var pop = document.createElement('div');
        pop.className = 'color-pop';
        var title = document.createElement('div');
        title.className = 'cp-title';
        pop.appendChild(title);
        var none = document.createElement('button');
        none.className = 'cp-none';
        pop.appendChild(none);
        var grid = document.createElement('div');
        grid.className = 'cp-grid';
        PALETTE.forEach(function (c) {
            var b = document.createElement('button');
            b.className = 'cp-swatch';
            b.dataset.color = c;
            b.title = c;
            b.style.background = c;
            grid.appendChild(b);
        });
        pop.appendChild(grid);
        var custom = document.createElement('label');
        custom.className = 'cp-custom';
        custom.textContent = 'More colors… ';
        var input = document.createElement('input');
        input.type = 'color';
        custom.appendChild(input);
        pop.appendChild(custom);
        return pop;
    }
})();
