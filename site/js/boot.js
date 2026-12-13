// 起動の見張り役（モジュールではない通常のスクリプト）。
// app.js が読み込みに失敗して画面が空のままなら、再読み込みを案内する。
(function () {
  function showError() {
    var app = document.getElementById('app');
    if (!app || app.getAttribute('data-ready') === '1') return;
    var box = document.createElement('section');
    box.className = 'panel center boot-error';
    var h = document.createElement('h2');
    h.textContent = 'うまく読み込めませんでした';
    var p = document.createElement('p');
    p.textContent = '新しい版に更新した直後は、古いファイルが残っていることがあります。再読み込みしてください。';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn big';
    b.textContent = '再読み込み';
    b.addEventListener('click', function () { location.reload(); });
    box.append(h, p, b);
    app.replaceChildren(box);
  }
  window.addEventListener('error', function () { setTimeout(showError, 0); });
  window.addEventListener('unhandledrejection', function () { setTimeout(showError, 0); });
  window.addEventListener('load', function () { setTimeout(showError, 3000); });
})();
