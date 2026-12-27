// Input page: tokenize the textarea and open the chart.
// sessionStorage keys read by chart.html:
//   src       token array            srcLines  source line of each token
//   srcText   chart text             style     .flowstyle text (may be empty)
//   srcFrom   textarea id the text came from, so it can be restored here
//   srcName   base file name used when saving

function build(taId, styleText) {
    var text = document.getElementById(taId).value;
    var r = FlowScript.tokenize(text);
    sessionStorage.setItem('src', JSON.stringify(r.tokens));
    sessionStorage.setItem('srcLines', JSON.stringify(r.lines));
    sessionStorage.setItem('srcText', text);
    sessionStorage.setItem('style', styleText || '');
    sessionStorage.setItem('srcFrom', taId);
    sessionStorage.removeItem('fsHistory');   // new chart: no undo history
    if (taId !== 'ta') sessionStorage.removeItem('srcName');
    window.location.href = './chart.html';
}

function getSrc()  { build('ta', document.getElementById('ta-style').value); }
function getSrc2() { build('ta2'); }
function getSrc3() { build('ta3'); }
function getSrc4() { build('ta4'); }
function getSrc5() { build('ta5'); }
function getSrc6() { build('ta6'); }
function getSrc7() { build('ta7'); }

// Open a .flowscript and/or .flowstyle file into the main editor.
function openFiles(files) {
    Array.prototype.forEach.call(files, function (file) {
        var reader = new FileReader();
        reader.onload = function () {
            if (/\.flowstyle$/i.test(file.name)) {
                document.getElementById('ta-style').value = reader.result;
            } else {
                document.getElementById('ta').value = reader.result;
                sessionStorage.setItem('srcName', file.name.replace(/\.[^.]*$/, ''));
            }
        };
        reader.readAsText(file);
    });
}

window.addEventListener('DOMContentLoaded', function () {
    // Coming back from the chart: show what was built (and saved) last.
    var from = sessionStorage.getItem('srcFrom');
    var text = sessionStorage.getItem('srcText');
    var ta = from && document.getElementById(from);
    if (ta && text !== null) ta.value = text;
    if (from === 'ta') document.getElementById('ta-style').value = sessionStorage.getItem('style') || '';

    var input = document.getElementById('open-file-input');
    document.getElementById('btn-open').addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () { openFiles(this.files); this.value = ''; });
});
