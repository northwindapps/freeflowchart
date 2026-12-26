// Long labels: wrap to a few lines, then end with "…" (CSS line clamp).
// Hovering a shortened label shows the full text at once in a tooltip
// (the browser's own title tooltip waits about a second). Exports show
// the full text (FSLabels.expand / collapse, called by export.js).
(function () {
    var LABELS = '.proc-doc-label, .proc-file-label, .proc-db-label, .d-body, p.process';
    var BOXES = '.proc-doc, .proc-file, .proc-db, .diamond, p.process';

    window.addEventListener('DOMContentLoaded', function () {
        // Wrap each label's content in a span the clamp applies to.
        document.querySelectorAll('#main ' + LABELS.split(', ').join(', #main ')).forEach(function (el) {
            if (el.querySelector(':scope > .fs-clamp')) return;
            var span = document.createElement('span');
            span.className = 'fs-clamp';
            // keep the connection dots and other widgets outside the span
            Array.prototype.slice.call(el.childNodes).forEach(function (n) {
                if (n.nodeType === 3 || (n.nodeType === 1 && !n.classList.contains('conn-dot'))) span.appendChild(n);
            });
            el.insertBefore(span, el.firstChild);
        });

        tip = document.createElement('div');
        tip.id = 'fs-tip';
        document.body.appendChild(tip);

        // Decide on hover, so the check uses the final layout and fonts.
        document.addEventListener('mouseover', function (e) {
            var t = e.target;
            if (dragging || !t.closest || !t.closest('#main')) { hideTip(); return; }
            if (t.classList.contains('endflow-label')) {
                if (t.scrollWidth > t.clientWidth + 1) showTip(t, t.value); else hideTip();
                return;
            }
            var li = t.closest('li');
            var box = li && li.querySelector(BOXES);
            var clamp = li && li.querySelector('.fs-clamp');
            // Only over the shape itself, not the empty rest of its <li>.
            if (!box || !clamp || !box.contains(t)) { hideTip(); return; }
            if (clamp.scrollHeight > clamp.clientHeight + 1) showTip(box, clamp.textContent.trim()); else hideTip();
        });
        document.addEventListener('mouseout', function (e) {
            if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('#main')) hideTip();
        });
        document.addEventListener('pointerdown', function () { dragging = true; hideTip(); });
        document.addEventListener('pointerup', function () { dragging = false; });
        window.addEventListener('scroll', hideTip, true);
    });

    var tip = null, tipFor = null, dragging = false;

    function showTip(anchor, text) {
        if (tipFor === anchor && tip.style.display === 'block') return;
        tipFor = anchor;
        tip.textContent = text;
        tip.style.display = 'block';
        var r = anchor.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
        var x = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, window.innerWidth - tw - 8));
        var y = r.bottom + 8;
        if (y + th > window.innerHeight - 8) y = Math.max(8, r.top - th - 8);   // no room below: above
        tip.style.left = x + 'px';
        tip.style.top = y + 'px';
    }
    function hideTip() {
        if (!tip) return;
        tip.style.display = 'none';
        tipFor = null;
    }

    // Full text for export: lift the clamp, and widen end labels (inputs
    // can't wrap) around their centre.
    var widened = [];
    function expand() {
        hideTip();
        document.body.classList.add('fs-exporting');
        document.querySelectorAll('#main .endflow-label').forEach(function (inp) {
            if (inp.scrollWidth <= inp.clientWidth + 1) return;
            var w = inp.scrollWidth + 8, w0 = inp.offsetWidth, l0 = inp.offsetLeft;
            widened.push([inp, inp.style.width, inp.style.left]);
            inp.style.width = w + 'px';
            inp.style.left = (l0 - (w - w0) / 2) + 'px';
        });
    }
    function collapse() {
        document.body.classList.remove('fs-exporting');
        widened.forEach(function (x) { x[0].style.width = x[1]; x[0].style.left = x[2]; });
        widened = [];
    }

    window.FSLabels = { expand: expand, collapse: collapse };
})();
