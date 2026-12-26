// .flowstyle: a small CSS subset that holds a chart's layout, styles and
// manual connections. Spec: docs/flowscript-format.md, section 3.
//
//   #charge { x: 400; y: 40 }            position (only on #id rules)
//   .error  { fill: #fdecea; border: red }
//   db      { fill: #eef4ff }
//   #charge:right -> #failed:left        manual connection
//
// Loaded after chart.js, drag.js and connect.js, so nodes and the connection
// layer exist when it runs.
(function () {
    var TYPES = ['process', 'db', 'file', 'diamond', 'endflow'];
    var SIDES = ['top', 'right', 'bottom', 'left'];
    var NAME = '[A-Za-z][A-Za-z0-9_-]*';
    var SEL_RE = new RegExp('^(?:[#.]' + NAME + '|' + TYPES.join('|') + ')$');
    var CONN_RE = new RegExp('^#(' + NAME + '):(' + SIDES.join('|') + ')\\s*->\\s*#(' + NAME + '):(' + SIDES.join('|') + ')$');

    // ---- parse / serialize -------------------------------------------------
    // The model is a list of items, kept in file order so comments and hand-
    // written rules survive a save:
    //   { type: 'comment', text }
    //   { type: 'rule', sels: ['#a', '.b'], props: [['fill', '#fff'], ...] }
    //   { type: 'conn', from, fromSide, to, toSide }
    // Each item remembers whether a blank line came before it.

    function parse(text) {
        var s = String(text || ''), p = 0, items = [];
        while (p < s.length) {
            var ws = s.slice(p).match(/^\s*/)[0];
            var blank = items.length > 0 && (ws.match(/\n/g) || []).length >= 2;
            p += ws.length;
            if (p >= s.length) break;

            if (s.startsWith('/*', p)) {
                var end = s.indexOf('*/', p + 2);
                end = end < 0 ? s.length : end + 2;
                items.push({ type: 'comment', text: s.slice(p, end), blank: blank });
                p = end;
                continue;
            }

            var stop = s.slice(p).search(/[{;\n]/);
            stop = stop < 0 ? s.length : p + stop;
            var head = s.slice(p, stop).trim();

            if (head.indexOf('->') >= 0) {
                var m = head.match(CONN_RE);
                if (m) items.push({ type: 'conn', from: m[1], fromSide: m[2], to: m[3], toSide: m[4], blank: blank });
                else console.warn('flowstyle: bad connection "' + head + '"');
                p = stop + 1;
            } else if (s[stop] === '{') {
                var close = s.indexOf('}', stop);
                if (close < 0) close = s.length;
                var sels = head.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
                sels.forEach(function (x) { if (!SEL_RE.test(x)) console.warn('flowstyle: unsupported selector "' + x + '"'); });
                var props = [];
                s.slice(stop + 1, close).split(';').forEach(function (decl) {
                    decl = decl.trim();
                    if (!decl) return;
                    var pm = decl.match(/^([A-Za-z-]+)\s*:\s*(.+)$/);
                    if (pm) props.push([pm[1].toLowerCase(), pm[2].trim()]);
                    else console.warn('flowstyle: bad declaration "' + decl + '"');
                });
                items.push({ type: 'rule', sels: sels, props: props, blank: blank });
                p = close + 1;
            } else {
                if (head) console.warn('flowstyle: ignored "' + head + '"');
                p = stop + 1;
            }
        }
        return items;
    }

    function serialize(items) {
        return items.map(function (it, k) {
            var line;
            if (it.type === 'comment') line = it.text;
            else if (it.type === 'conn') line = '#' + it.from + ':' + it.fromSide + ' -> #' + it.to + ':' + it.toSide;
            else line = it.sels.join(', ') + ' { ' + it.props.map(function (pr) { return pr[0] + ': ' + pr[1]; }).join('; ') + ' }';
            return (it.blank && k > 0 ? '\n' : '') + line;
        }).join('\n') + (items.length ? '\n' : '');
    }

    // ---- values (allowlist, spec 4.2) ----------------------------------------

    function color(v) {
        if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v;
        if (/^[a-z]+$/i.test(v) && window.CSS && CSS.supports('color', v)) return v;
        return null;
    }
    function num(v, min, max) {
        var m = String(v).match(/^(-?\d+(?:\.\d+)?)(?:px)?$/);
        if (!m) return null;
        var n = parseFloat(m[1]);
        if (!isFinite(n) || (min !== undefined && n < min) || (max !== undefined && n > max)) return null;
        return n;
    }
    var CHECK = {
        'fill':         color,
        'border':       color,
        'text':         color,
        'border-width': function (v) { var n = num(v, 0, 10); return n === null ? null : n + 'px'; },
        'border-style': function (v) { return /^(solid|dashed|dotted)$/.test(v) ? v : null; },
        'font-weight':  function (v) { return /^(normal|bold)$/.test(v) ? v : null; }
    };

    // ---- nodes -------------------------------------------------------------

    function nodeLis() { return Array.prototype.slice.call(document.querySelectorAll('#main > li[id]')); }

    function typeOf(li) {
        if (li.classList.contains('d')) return 'diamond';
        if (li.querySelector('.proc-db')) return 'db';
        if (li.querySelector('.proc-file')) return 'file';
        if (li.querySelector('.endflow')) return 'endflow';
        if (li.querySelector('.proc-doc, p.process')) return 'process';
        return null;
    }

    function liById(id) {
        if (!FlowScript.isName(id)) return null;
        return document.querySelector('#main > li[data-fs-id="' + id + '"]');
    }

    // Apply checked values as single style properties, never as CSS text.
    function applyStyle(li, type, props) {
        var box = type === 'diamond' ? li.querySelector('.diamond')
                : li.querySelector('.proc-doc, p.process, .proc-file, .proc-db, .endflow');
        if (!box) return;
        var textEl = type === 'diamond' ? li.querySelector('.d-body')
                   : type === 'endflow' ? li.querySelector('.endflow-label') : box;
        Object.keys(props).forEach(function (k) {
            var v = props[k];
            if (k === 'text') { textEl.style.color = v; return; }
            if (k === 'font-weight') { textEl.style.fontWeight = v; return; }
            if (type === 'diamond') {
                // The diamond is drawn with CSS borders; only its fill can change.
                if (k === 'fill') box.style.setProperty('--fs-fill', v);
                else console.warn('flowstyle: "' + k + '" is not supported on diamonds');
                return;
            }
            if (k === 'fill')         { box.style.backgroundColor = v; box.style.setProperty('--fs-fill', v); }
            if (k === 'border')       { box.style.borderColor = v; box.style.setProperty('--fs-border', v); }
            if (k === 'border-width') box.style.borderWidth = v;
            if (k === 'border-style') box.style.borderStyle = v;
        });
    }

    function apply(items) {
        var allIds = window._fsAllIds || {};
        items.forEach(function (it) {
            if (it.type !== 'rule') return;
            it.sels.forEach(function (x) {
                if (x[0] === '#' && !allIds[x.slice(1)]) console.warn('flowstyle: no node with ID ' + x);
            });
        });

        nodeLis().forEach(function (li) {
            var type = typeOf(li);
            if (!type) return;
            var id = li.dataset.fsId, classes = (li.dataset.fsClass || '').split(' ').filter(Boolean);
            // Collect matching declarations, then sort by specificity (type <
            // .class < #id), keeping file order among equals: the CSS cascade.
            var hits = [];
            items.forEach(function (it, order) {
                if (it.type !== 'rule') return;
                var spec = 0;
                it.sels.forEach(function (x) {
                    if (x === type) spec = Math.max(spec, 1);
                    else if (x[0] === '.' && classes.indexOf(x.slice(1)) >= 0) spec = Math.max(spec, 2);
                    else if (id && x === '#' + id) spec = Math.max(spec, 3);
                });
                if (spec) hits.push({ spec: spec, order: order, it: it });
            });
            hits.sort(function (a, b) { return a.spec - b.spec || a.order - b.order; });

            var style = {}, x = null, y = null;
            hits.forEach(function (h) {
                h.it.props.forEach(function (pr) {
                    var k = pr[0], v = pr[1];
                    if (k === 'x' || k === 'y') {
                        if (h.spec !== 3 || h.it.sels.length !== 1) { console.warn('flowstyle: x/y only work in a rule for one #id'); return; }
                        var n = num(v);
                        if (n === null) { console.warn('flowstyle: bad ' + k + ' "' + v + '"'); return; }
                        if (k === 'x') x = n; else y = n;
                        return;
                    }
                    if (!CHECK[k]) { console.warn('flowstyle: unknown property "' + k + '"'); return; }
                    var ok = CHECK[k](v);
                    if (ok === null) console.warn('flowstyle: bad value for ' + k + ': "' + v + '"');
                    else style[k] = ok;
                });
            });

            if (x !== null || y !== null) {
                li.style.position = 'absolute';
                if (x !== null) li.style.left = x + 'px';
                if (y !== null) li.style.top = y + 'px';
                li.dataset.fsMoved = '1';
            }
            applyStyle(li, type, style);
        });

        items.forEach(function (it) {
            if (it.type !== 'conn') return;
            var a = liById(it.from), b = liById(it.to);
            if (!a || !b) {
                if (!allIds[it.from] || !allIds[it.to]) console.warn('flowstyle: connection to unknown node #' + (allIds[it.from] ? it.to : it.from));
                return;   // otherwise the nodes are on another page
            }
            if (window._addManualConnection) {
                window._addManualConnection(window._connElFor(a), it.fromSide, window._connElFor(b), it.toSide);
            }
        });
    }

    // ---- save ---------------------------------------------------------------

    var model = [];

    // Give a node an ID the first time it is saved, generated from its label,
    // and remember to add it to its line in the chart text (spec 3.3).
    function ensureId(li, lineEdits) {
        if (li.dataset.fsId) return li.dataset.fsId;
        var allIds = window._fsAllIds;
        if (li.dataset.fileOf) {
            var owner = document.getElementById(li.dataset.fileOf);
            var oid = owner && ensureId(owner, lineEdits);
            if (!oid) return null;
            li.dataset.fsId = oid + '-file';
            allIds[li.dataset.fsId] = true;
            return li.dataset.fsId;
        }
        if (li.dataset.fsLine === undefined) return null;
        var base = FlowScript.slug(li.dataset.fsLabel, typeOf(li) || 'node'), id = base;
        for (var k = 2; allIds[id] || allIds[id + '-file']; k++) id = base + '-' + k;
        allIds[id] = true;
        li.dataset.fsId = id;
        lineEdits[li.dataset.fsLine] = id;
        var file = document.querySelector('#main > li[data-file-of="' + li.id + '"]');
        if (file && !file.dataset.fsId) { file.dataset.fsId = id + '-file'; allIds[file.dataset.fsId] = true; }
        return id;
    }

    function setPos(id, x, y) {
        var rules = model.filter(function (it) { return it.type === 'rule' && it.sels.length === 1 && it.sels[0] === '#' + id; });
        var rule = rules.filter(function (r) { return r.props.some(function (p) { return p[0] === 'x' || p[0] === 'y'; }); })[0] || rules[0];
        if (!rule) {
            rule = { type: 'rule', sels: ['#' + id], props: [] };
            // keep positions together: after the last rule that has one
            var at = -1;
            model.forEach(function (it, k) {
                if (it.type === 'rule' && it.props.some(function (p) { return p[0] === 'x'; })) at = k;
            });
            if (at < 0) model.push(rule); else model.splice(at + 1, 0, rule);
        }
        [['y', y], ['x', x]].forEach(function (kv) {
            var pr = rule.props.filter(function (p) { return p[0] === kv[0]; })[0];
            if (pr) pr[1] = String(kv[1]);
            else rule.props.unshift([kv[0], String(kv[1])]);
        });
    }

    function save() {
        var allIds = window._fsAllIds || {};
        var lineEdits = {}, skipped = 0;

        nodeLis().forEach(function (li) {
            if (!li.dataset.fsMoved) return;
            var id = ensureId(li, lineEdits);
            if (!id) { skipped++; return; }
            setPos(id, Math.round(parseFloat(li.style.left) || 0), Math.round(parseFloat(li.style.top) || 0));
        });

        // Manual connections: replace those on this page, keep other pages'.
        var conns = [];
        (window._getConnections ? window._getConnections() : []).forEach(function (c) {
            if (!c.manual) return;
            var a = c.from.closest('li'), b = c.to.closest('li');
            var ia = a && ensureId(a, lineEdits), ib = b && ensureId(b, lineEdits);
            if (!ia || !ib) { skipped++; return; }
            conns.push({ type: 'conn', from: ia, fromSide: c.fromSide, to: ib, toSide: c.toSide });
        });
        var firstConn = -1;
        model = model.filter(function (it, k) {
            if (it.type !== 'conn') return true;
            if (firstConn < 0) firstConn = k;
            var onPage = liById(it.from) && liById(it.to);
            return !onPage && allIds[it.from] && allIds[it.to];
        });
        if (conns.length) {
            conns[0].blank = true;
            var at = firstConn < 0 ? model.length : Math.min(firstConn, model.length);
            Array.prototype.splice.apply(model, [at, 0].concat(conns));
        }

        // Drop positions of nodes that no longer exist anywhere in the file.
        model = model.filter(function (it) {
            if (it.type !== 'rule' || it.sels.length !== 1 || it.sels[0][0] !== '#' || allIds[it.sels[0].slice(1)]) return true;
            it.props = it.props.filter(function (p) { return p[0] !== 'x' && p[0] !== 'y'; });
            return it.props.length > 0;
        });

        var styleText = serialize(model);
        var text = sessionStorage.getItem('srcText') || '';
        var added = Object.keys(lineEdits);
        if (added.length) {
            var lines = text.split(/\r?\n/);
            added.forEach(function (n) {
                if (lines[n] !== undefined) lines[n] = lines[n].replace(/\s+$/, '') + ' #' + lineEdits[n];
            });
            text = lines.join('\n');
        }

        // Keep the session in step, so the editor and other pages see it.
        var r = FlowScript.tokenize(text);
        sessionStorage.setItem('src', JSON.stringify(r.tokens));
        sessionStorage.setItem('srcLines', JSON.stringify(r.lines));
        sessionStorage.setItem('srcText', text);
        sessionStorage.setItem('style', styleText);
        sessionStorage.setItem('srcFrom', 'ta');

        var base = sessionStorage.getItem('srcName') || 'chart';
        download(base + '.flowscript', text);
        download(base + '.flowstyle', styleText);

        var msg = 'Saved';
        if (added.length) msg += ' · ' + added.length + ' ID' + (added.length > 1 ? 's' : '') + ' added to chart text';
        if (skipped) msg += ' · ' + skipped + ' item' + (skipped > 1 ? 's' : '') + ' not saved (no line info)';
        status(msg);
    }

    function download(name, text) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }

    function status(msg) {
        var el = document.getElementById('save-status');
        if (!el) return;
        el.textContent = msg;
        clearTimeout(status.t);
        status.t = setTimeout(function () { el.textContent = ''; }, 5000);
    }

    window.addEventListener('DOMContentLoaded', function () {
        if (!document.getElementById('main') || !sessionStorage.getItem('src')) return;
        model = parse(sessionStorage.getItem('style') || '');
        apply(model);
        var btn = document.getElementById('btn-save');
        if (btn) btn.addEventListener('click', save);
    });

    window.FlowStyle = { parse: parse, serialize: serialize };
})();
