// Left sidebar on the chart page: edit the chart text and .flowstyle and
// rebuild in place, without going back to the input page.
(function () {
    var OPEN_KEY = 'fsSidebarOpen';   // localStorage: remembered across visits
    var synced = { text: '', style: '' };   // what the boxes last showed from the session

    window.addEventListener('DOMContentLoaded', function () {
        var bar = document.getElementById('sidebar');
        if (!bar) return;
        var taText = document.getElementById('sb-text');
        var taStyle = document.getElementById('sb-style');
        var note = document.getElementById('sb-note');

        synced = FlowStyle.current();
        taText.value = synced.text;
        taStyle.value = synced.style;
        if (synced.style) document.getElementById('sb-style-box').open = true;

        setOpen(localStorage.getItem(OPEN_KEY) !== '0');
        document.getElementById('btn-sidebar').addEventListener('click', function () {
            setOpen(!document.body.classList.contains('sidebar-open'));
        });
        document.getElementById('sb-close').addEventListener('click', function () { setOpen(false); });

        function dirty() { return taText.value !== synced.text || taStyle.value !== synced.style; }
        function showDirty() {
            note.textContent = dirty() ? 'Not built yet. Ctrl/\u2318+Enter to build.' : '';
        }
        taText.addEventListener('input', showDirty);
        taStyle.addEventListener('input', showDirty);

        // Moves, connections and undo/redo change the text (IDs) and style.
        // Show it, unless the user is in the middle of editing.
        document.addEventListener('fs:state', function (e) {
            var st = e.detail;
            if (taText.value === synced.text) taText.value = st.text;
            if (taStyle.value === synced.style) taStyle.value = st.style;
            synced = st;
            showDirty();
        });

        function build() {
            var changed = FlowStyle.build({ text: taText.value, style: taStyle.value });
            if (!changed) { note.textContent = 'No changes.'; return; }
            location.reload();   // keeps ?page=N
        }
        document.getElementById('sb-build').addEventListener('click', build);

        [taText, taStyle].forEach(function (ta) {
            ta.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); build(); return; }
                // Tab indents instead of leaving the box.
                if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
                    e.preventDefault();
                    var a = ta.selectionStart, b = ta.selectionEnd;
                    ta.setRangeText('  ', a, b, 'end');
                    ta.dispatchEvent(new Event('input'));
                }
            });
        });
    });

    function setOpen(open) {
        document.body.classList.toggle('sidebar-open', open);
        localStorage.setItem(OPEN_KEY, open ? '1' : '0');
        var btn = document.getElementById('btn-sidebar');
        if (btn) btn.classList.toggle('active', open);
    }
})();
