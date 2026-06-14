// ─── Shared initialization logic ────────────────────────────────────────────
function initPage() {
    // 1. Page transition effect
    const container = document.querySelector('.page-container');
    if (container) {
        // Trigger reflow so CSS transition plays
        container.getBoundingClientRect();
        container.classList.add('loaded');
    }

    // 2. Active class highlighting for navigation
    const path = window.location.pathname;
    const pageName = path.split("/").pop() || "index.html";

    document.querySelectorAll('.tab-link').forEach(link => {
        const href = link.getAttribute('href');
        if (href === pageName || (pageName === "" && href === "index.html")) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // 3. Initialize Lightbox modal if present on the page
    initLightbox();

    // 4. Initialize Emotion Curve if canvas is present
    initEmotionCurve();
}

// Fallback for cold / first-time load (turbo:load may not fire here)
document.addEventListener("DOMContentLoaded", initPage);

// Fires on every Turbo-driven navigation (page change without full reload)
document.addEventListener("turbo:load", initPage);

// Delay visit to allow fade-out transition
let isTransitioning = false;
document.addEventListener("turbo:before-visit", (event) => {
    const container = document.querySelector('.page-container');
    if (container && !isTransitioning) {
        event.preventDefault();
        container.classList.remove('loaded');
        isTransitioning = true;
        setTimeout(() => {
            Turbo.visit(event.detail.url);
            isTransitioning = false;
        }, 300); // matches transition time
    }
});

// Lightbox functionality
function initLightbox() {
    const wrapper = document.querySelector('.showcase-image-wrapper');
    const modal = document.querySelector('.lightbox-modal');
    if (!wrapper || !modal) return;

    const closeBtn = modal.querySelector('.lightbox-close');
    
    wrapper.addEventListener('click', () => {
        modal.classList.add('active');
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            modal.classList.remove('active');
        });
    }

    modal.addEventListener('click', () => {
        modal.classList.remove('active');
    });
}

// Emotion Curve Canvas rendering
function initEmotionCurve() {
    const canvas = document.getElementById('emotionCurveCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const tooltip = document.getElementById('curveTooltip');
    if (!ctx || !tooltip) return;

    const stageData = [
        { label: 'Mencari Inspirasi', emotion: 'Antusias & Penasaran', value: 0.85, color: '#2D7D52' },
        { label: 'Memutuskan Pembelian', emotion: 'Hati-hati & Selektif', value: 0.55, color: '#4A6FA5' },
        { label: 'Persiapan Merakit', emotion: 'Semangat tapi Ragu', value: 0.45, color: '#C4993A' },
        { label: 'Proses Merakit', emotion: 'Frustrasi & Bingung', value: 0.15, color: '#C0392B' },
        { label: 'Selesai Merakit', emotion: 'Lega & Puas / Kecewa', value: 0.55, color: '#7A6C55' },
    ];

    let animationProgress = 0;
    let dotPositions = [];

    function resizeCanvas() {
        if (!canvas.parentElement) return;
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = rect.width + 'px';
        canvas.style.height = rect.height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getPointOnCurve(points, t) {
        const segCount = points.length - 1;
        const segT = t * segCount;
        const segIndex = Math.min(Math.floor(segT), segCount - 1);
        const localT = segT - segIndex;

        const p0 = points[Math.max(segIndex - 1, 0)];
        const p1 = points[segIndex];
        const p2 = points[Math.min(segIndex + 1, points.length - 1)];
        const p3 = points[Math.min(segIndex + 2, points.length - 1)];

        const tt = localT;
        const tt2 = tt * tt;
        const tt3 = tt2 * tt;

        const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * tt + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * tt2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * tt3);
        const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * tt + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * tt3);

        return { x, y };
    }

    function drawCurve() {
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;

        const padX = 50;
        const padTop = 30;
        const padBottom = 20;
        const chartW = w - padX * 2;
        const chartH = h - padTop - padBottom;

        ctx.clearRect(0, 0, w, h);

        // Grid lines
        ctx.strokeStyle = 'rgba(0,0,0,0.04)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padTop + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padX, y);
            ctx.lineTo(w - padX, y);
            ctx.stroke();
        }

        // Y-axis labels
        const yLabels = ['Sangat Positif', 'Positif', 'Netral', 'Negatif', 'Sangat Negatif'];
        ctx.font = '10px Poppins, sans-serif';
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const y = padTop + (chartH / 4) * i + 3;
            ctx.fillText(yLabels[i], padX - 10, y);
        }

        // Calculate points
        const points = stageData.map((d, i) => ({
            x: padX + (chartW / (stageData.length - 1)) * i,
            y: padTop + chartH * (1 - d.value),
        }));

        dotPositions = points.map((p, i) => ({
            ...p,
            data: stageData[i],
            radius: 8,
        }));

        // Draw animated curve
        const totalSteps = 200;
        const currentSteps = Math.floor(animationProgress * totalSteps);

        // Gradient fill under curve
        if (currentSteps > 1) {
            const fillGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
            fillGrad.addColorStop(0, 'rgba(74,111,165,0.10)');
            fillGrad.addColorStop(1, 'rgba(74,111,165,0.0)');

            ctx.beginPath();
            let firstPt = getPointOnCurve(points, 0);
            ctx.moveTo(firstPt.x, padTop + chartH);
            ctx.lineTo(firstPt.x, firstPt.y);

            for (let i = 1; i <= currentSteps; i++) {
                const t = i / totalSteps;
                const pt = getPointOnCurve(points, t);
                ctx.lineTo(pt.x, pt.y);
            }

            const lastPt = getPointOnCurve(points, currentSteps / totalSteps);
            ctx.lineTo(lastPt.x, padTop + chartH);
            ctx.closePath();
            ctx.fillStyle = fillGrad;
            ctx.fill();
        }

        // Draw curve line
        if (currentSteps > 0) {
            const lineGrad = ctx.createLinearGradient(padX, 0, w - padX, 0);
            lineGrad.addColorStop(0, '#2D7D52');
            lineGrad.addColorStop(0.25, '#4A6FA5');
            lineGrad.addColorStop(0.5, '#C4993A');
            lineGrad.addColorStop(0.75, '#C0392B');
            lineGrad.addColorStop(1, '#7A6C55');

            ctx.beginPath();
            let firstPt = getPointOnCurve(points, 0);
            ctx.moveTo(firstPt.x, firstPt.y);
            for (let i = 1; i <= currentSteps; i++) {
                const t = i / totalSteps;
                const pt = getPointOnCurve(points, t);
                ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
        }

        // Draw dots
        const visibleDots = Math.floor(animationProgress * stageData.length * 1.2);
        points.forEach((p, i) => {
            if (i > visibleDots) return;

            // Glow
            const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 18);
            glow.addColorStop(0, stageData[i].color + '30');
            glow.addColorStop(1, stageData[i].color + '00');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
            ctx.fill();

            // Outer ring
            ctx.beginPath();
            ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = stageData[i].color;
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Inner dot
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = stageData[i].color;
            ctx.fill();
        });
    }

    let startTime = null;
    function animate(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        animationProgress = Math.min(elapsed / 1800, 1);
        drawCurve();
        if (animationProgress < 1) {
            requestAnimationFrame(animate);
        }
    }

    // Tooltip interaction
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        let found = false;
        for (const dot of dotPositions) {
            const dx = mx - dot.x;
            const dy = my - dot.y;
            if (Math.sqrt(dx * dx + dy * dy) < 20) {
                tooltip.querySelector('.tt-stage').textContent = dot.data.label;
                tooltip.querySelector('.tt-emotion').textContent = dot.data.emotion;
                tooltip.style.left = (dot.x + 16) + 'px';
                tooltip.style.top = (dot.y - 40) + 'px';
                tooltip.classList.add('visible');
                canvas.style.cursor = 'pointer';
                found = true;
                break;
            }
        }
        if (!found) {
            tooltip.classList.remove('visible');
            canvas.style.cursor = 'default';
        }
    });

    canvas.addEventListener('mouseleave', () => {
        tooltip.classList.remove('visible');
    });

    // Resize and initial draw
    resizeCanvas();
    requestAnimationFrame(animate);

    // Watch resize (with cleanup to avoid multiple listener accumulation on navigation)
    const resizeHandler = () => {
        if (!document.body.contains(canvas)) {
            window.removeEventListener('resize', resizeHandler);
            return;
        }
        resizeCanvas();
        if (animationProgress >= 1) drawCurve();
    };
    window.addEventListener('resize', resizeHandler);

    // Intersection observer to animate when scrolled to
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                startTime = null;
                animationProgress = 0;
                requestAnimationFrame(animate);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    observer.observe(canvas);
}
