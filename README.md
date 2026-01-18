<!-- В index.html добавь этот блок ПОД основным меню: -->
<div id="about-page" style="
    display: none;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: black;
    color: white;
    text-align: center;
    padding-top: 100px;
    z-index: 10000;
">
    <h1>МЫ ТУТ</h1>
    <button onclick="
        document.getElementById('about-page').style.display = 'none';
        document.getElementById('game-menu').style.display = 'flex';
    ">← Назад</button>
</div>

<!-- Измени кнопку: -->
<button id="info-btn" class="menu-btn" onclick="
    document.getElementById('game-menu').style.display = 'none';
    document.getElementById('about-page').style.display = 'block';
">
    ОБ ИГРЕ
</button>