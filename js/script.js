document.addEventListener('DOMContentLoaded', async () => {
    const videoElement = document.getElementById('hero-video');
    const navbar = document.getElementById('navbar');

    // 1. Автоматическая смена фонового видео (1.mp4, 2.mp4, 3.mp4...)
    if (videoElement) {
        let videoIndex = 1;
        videoElement.addEventListener('ended', () => {
            videoElement.style.opacity = '0';
            setTimeout(() => {
                videoIndex++;
                videoElement.src = `assets/video/${videoIndex}.mp4`;
                videoElement.load();

                videoElement.onerror = () => {
                    videoIndex = 1;
                    videoElement.src = 'assets/video/1.mp4';
                    videoElement.load();
                    videoElement.play().catch(() => {});
                    videoElement.style.opacity = '1';
                    videoElement.onerror = null;
                };

                videoElement.oncanplay = () => {
                    videoElement.play().catch(() => {});
                    videoElement.style.opacity = '1';
                    videoElement.oncanplay = null;
                };
            }, 1200);
        });
    }

    // 2. Изменение навигации при прокрутке
    window.addEventListener('scroll', () => {
        if (!navbar) return;
        navbar.classList.toggle('scrolled', window.scrollY > 50);
    });

    // 3. Автозагрузка проектов из папок assets/img/project-1, project-2...
    const projectsSection = document.getElementById('work');
    const modal = document.getElementById('gallery-modal');
    const modalImg = document.getElementById('modal-img');
    const modalTitle = document.getElementById('modal-title');
    const modalCounter = document.getElementById('modal-counter');
    const closeBtn = document.querySelector('.modal-close');
    const prevBtn = document.querySelector('.modal-prev');
    const nextBtn = document.querySelector('.modal-next');

    let currentPhotos = [];
    let currentPhotoIndex = 0;

    function updateModalImage() {
        if (!currentPhotos.length) return;
        modalImg.src = currentPhotos[currentPhotoIndex];
        modalCounter.textContent = `${currentPhotoIndex + 1} / ${currentPhotos.length}`;
    }

    function showModal(photos, title) {
        currentPhotos = photos;
        currentPhotoIndex = 0;
        modalTitle.textContent = title;
        updateModalImage();
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function checkImg(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(url);
            img.onerror = () => resolve(null);
            img.src = url;
        });
    }

    // Чтение названия проекта из файла info.js внутри папки (если он есть)
    function loadProjectInfo(folder, index) {
        return new Promise((resolve) => {
            window.PROJECT_INFO = null;
            const script = document.createElement('script');
            script.src = `${folder}/info.js`;

            script.onload = () => {
                const data = window.PROJECT_INFO || {};
                resolve({
                    title: data.title || `PROJECT ${index}`,
                    subtitle: data.subtitle || 'Architecture & Design'
                });
                script.remove();
            };

            script.onerror = () => {
                resolve({
                    title: `PROJECT ${index}`,
                    subtitle: 'Architecture & Design'
                });
                script.remove();
            };

            document.body.appendChild(script);
        });
    }

    if (projectsSection) {
        for (let i = 1; i <= 50; i++) {
            const folder = `assets/img/project-${i}`;
            const cover = await checkImg(`${folder}/1.jpg`) 
                       || await checkImg(`${folder}/1.png`) 
                       || await checkImg(`${folder}/1.webp`)
                       || await checkImg(`${folder}/1.jpeg`);

            if (!cover) break;

            const info = await loadProjectInfo(folder, i);

            const card = document.createElement('div');
            card.className = 'project-card';
            card.innerHTML = `
                <div class="project-img-wrapper">
                    <img src="${cover}" alt="${info.title}" loading="lazy">
                </div>
                <div class="project-info">
                    <h3>${info.title}</h3>
                    <p>${info.subtitle}</p>
                </div>
            `;

            const wrapper = card.querySelector('.project-img-wrapper');
            wrapper.addEventListener('click', async () => {
                showModal([cover], info.title);

                if (!card._cachedPhotos) {
                    const promises = [];
                    for (let p = 1; p <= 35; p++) {
                        promises.push(checkImg(`${folder}/${p}.jpg`).then(res => res ? { index: p, url: res } : null));
                        promises.push(checkImg(`${folder}/${p}.png`).then(res => res ? { index: p, url: res } : null));
                        promises.push(checkImg(`${folder}/${p}.webp`).then(res => res ? { index: p, url: res } : null));
                        promises.push(checkImg(`${folder}/${p}.jpeg`).then(res => res ? { index: p, url: res } : null));
                    }
                    const results = (await Promise.all(promises)).filter(Boolean);

                    const uniquePhotos = [];
                    const usedNumbers = new Set();
                    for (const item of results) {
                        if (!usedNumbers.has(item.index)) {
                            usedNumbers.add(item.index);
                            uniquePhotos.push(item.url);
                        }
                    }
                    card._cachedPhotos = uniquePhotos.length > 0 ? uniquePhotos : [cover];
                }

                currentPhotos = card._cachedPhotos;
                updateModalImage();
            });

            projectsSection.appendChild(card);
        }
    }

    // 4. Управление галереей (кнопки, клавиши, свайпы)
    function closeModal() {
        modal.classList.remove('open');
        document.body.style.overflow = '';
    }

    function showPrev() {
        if (!currentPhotos.length) return;
        currentPhotoIndex = (currentPhotoIndex - 1 + currentPhotos.length) % currentPhotos.length;
        updateModalImage();
    }

    function showNext() {
        if (!currentPhotos.length) return;
        currentPhotoIndex = (currentPhotoIndex + 1) % currentPhotos.length;
        updateModalImage();
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }
    if (prevBtn) prevBtn.addEventListener('click', showPrev);
    if (nextBtn) nextBtn.addEventListener('click', showNext);

    document.addEventListener('keydown', (e) => {
        if (!modal || !modal.classList.contains('open')) return;
        if (e.key === 'Escape') closeModal();
        if (e.key === 'ArrowLeft') showPrev();
        if (e.key === 'ArrowRight') showNext();
    });

    let touchStartX = 0;
    if (modal) {
        modal.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        modal.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].screenX;
            const diff = touchStartX - touchEndX;
            if (Math.abs(diff) > 40) {
                if (diff > 0) showNext();
                else showPrev();
            }
        }, { passive: true });
    }
});
