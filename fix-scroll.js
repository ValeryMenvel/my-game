// fix-scroll.js - дополнительные фиксы для скролла
(function() {
    'use strict';
    
    console.log('🔧 Применение дополнительных фиксов скролла...');
    
    // 1. Убираем скролл у всех возможных элементов
    const fixElement = (element) => {
        if (!element) return;
        
        element.style.overflow = 'hidden';
        element.style.overscrollBehavior = 'none';
        element.style.webkitOverflowScrolling = 'none';
        
        // Для body и html дополнительные фиксы
        if (element.tagName === 'BODY' || element.tagName === 'HTML') {
            element.style.position = 'fixed';
            element.style.width = '100%';
            element.style.height = '100%';
            element.style.top = '0';
            element.style.left = '0';
            element.style.right = '0';
            element.style.bottom = '0';
        }
    };
    
    // Применяем ко всем элементам
    fixElement(document.documentElement);
    fixElement(document.body);
    
    const allElements = document.querySelectorAll('*');
    allElements.forEach(el => {
        el.style.overflow = 'hidden';
        el.style.maxHeight = '100vh';
    });
    
    // 2. Предотвращаем жесты масштабирования
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (e) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            e.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
    
    // 3. Предотвращаем pull-to-refresh
    document.addEventListener('touchmove', (e) => {
        if (e.scale !== 1) {
            e.preventDefault();
        }
    }, { passive: false });
    
    // 4. Убираем bounce эффект на iOS
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        document.body.style.webkitOverflowScrolling = 'touch';
        
        // Фикс для Safari
        document.addEventListener('touchstart', () => {
            if (window.pageYOffset === 0) {
                window.scrollTo(0, 1);
            }
        }, { passive: true });
        
        document.addEventListener('touchmove', (e) => {
            if (e.touches.length > 1) {
                e.preventDefault();
            }
        }, { passive: false });
    }
    
    // 5. Фикс для адресной строки в мобильных браузерах
    window.addEventListener('resize', () => {
        setTimeout(() => {
            document.documentElement.style.height = '100%';
            document.body.style.height = '100%';
        }, 100);
    });
    
    // 6. Предотвращаем выделение текста
    document.addEventListener('selectstart', (e) => {
        e.preventDefault();
        return false;
    });
    
    // 7. Предотвращаем контекстное меню
    document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        return false;
    });
    
    console.log('✅ Дополнительные фиксы скролла применены');
})();