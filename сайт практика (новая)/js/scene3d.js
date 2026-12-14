// 3D-слой сайта (Three.js).
// Главная: хромовое слово HIRO, хромовая цепь через всю страницу и «ядро» в скролл-истории.
// Остальные страницы: небольшая хромовая фигура в шапке раздела, подсвеченная цветом раздела.
// 3D можно выключить кнопкой в шапке (выбор запоминается). При «уменьшении движения» в системе
// сцена рисуется один раз без анимации.
(function () {
  const root = document.documentElement;
  let off = false;
  try { off = localStorage.getItem("hiro-3d") === "off"; } catch (e) { /* без хранилища */ }
  if (off) { root.classList.add("no-3d"); return; }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHome = document.body.dataset.section === "home";
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/";

  // Проверяем, есть ли WebGL, до загрузки библиотеки
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) { root.classList.add("no-3d"); return; }

  const host = isHome ? document.getElementById("stage") : makeHeroHost();
  if (!host) return;

  function makeHeroHost() {
    const hero = document.querySelector(".hero");
    if (!hero) return null;
    const box = document.createElement("div");
    box.className = "hero-3d";
    box.setAttribute("aria-hidden", "true");
    hero.appendChild(box);
    return box;
  }

  Promise.all([
    import(THREE_URL + "build/three.module.js"),
    import(THREE_URL + "examples/jsm/environments/RoomEnvironment.js")
  ]).then(([THREE, env]) => {
    if (isHome) {
      Promise.all([
        import(THREE_URL + "examples/jsm/loaders/FontLoader.js"),
        import(THREE_URL + "examples/jsm/geometries/TextGeometry.js")
      ]).then(([fl, tg]) => buildHome(THREE, env.RoomEnvironment, fl.FontLoader, tg.TextGeometry))
        .catch(fail);
    } else {
      buildEmblem(THREE, env.RoomEnvironment);
    }
  }).catch(fail);

  function fail(err) {
    console.warn("3D не загрузился, сайт работает без него:", err && err.message);
    root.classList.add("no-3d");
  }

  /* ---------- общие части ---------- */
  function makeRenderer(THREE, RoomEnvironment, canvasHost) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    canvasHost.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
    return { renderer, scene };
  }

  function cssColor(name, fallback) {
    const v = getComputedStyle(document.body).getPropertyValue(name).trim();
    return v || fallback;
  }

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", e => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------- главная ---------- */
  function buildHome(THREE, RoomEnvironment, FontLoader, TextGeometry) {
    const { renderer, scene } = makeRenderer(THREE, RoomEnvironment, host);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 12);

    // Свет: мягкий ключевой и цветной контровой, его цвет меняется по главам
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-4, 6, 8);
    scene.add(key);
    const rim = new THREE.PointLight(0x50dcff, 60, 30, 1.6);
    rim.position.set(2, 1, -4);
    scene.add(rim);
    const fill = new THREE.PointLight(0x50dcff, 25, 25, 1.8);
    fill.position.set(-5, -3, 4);
    scene.add(fill);

    const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe4ee, metalness: 1, roughness: 0.16 });

    // 1. Слово HIRO
    const word = new THREE.Group();
    scene.add(word);
    new FontLoader().load(THREE_URL + "examples/fonts/helvetiker_bold.typeface.json", font => {
      const geo = new TextGeometry("HIRO", {
        font, size: 1, height: 0.42, depth: 0.42, curveSegments: 10,
        bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.035, bevelSegments: 6
      });
      geo.center();
      const mesh = new THREE.Mesh(geo, chrome);
      word.add(mesh);
      word.userData.width = geo.boundingBox.max.x - geo.boundingBox.min.x;
      layout();
      document.documentElement.classList.add("has-3d");
      renderOnce();
      buildSpinningH(THREE, RoomEnvironment, TextGeometry, font);
    }, undefined, fail);

    // 2. Хромовая цепь вдоль кривой через всю сцену (один InstancedMesh)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4, 13, -11),
      new THREE.Vector3(-1.5, 4.5, -7),
      new THREE.Vector3(1.5, 1.2, -6),
      new THREE.Vector3(6, 0.4, -7),
      new THREE.Vector3(11, -1, -10),
      new THREE.Vector3(19, -2, -15)
    ]);
    const LINK_SCALE = 0.5;
    const LINKS = Math.round(curve.getLength() / (0.74 * LINK_SCALE));
    const linkGeo = new THREE.TorusGeometry(0.5, 0.12, 12, 32);
    linkGeo.scale(1, 1.6, 1);
    const chain = new THREE.InstancedMesh(linkGeo, chrome, LINKS);
    chain.frustumCulled = false;
    scene.add(chain);
    const tmp = new THREE.Object3D();
    const up = new THREE.Vector3();
    function placeChain(offset) {
      offset = ((offset % 1) + 1) % 1;
      for (let i = 0; i < LINKS; i++) {
        const t = ((i / LINKS) * 0.98 + offset) % 1;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        tmp.position.copy(p);
        up.copy(p).add(tan);
        tmp.lookAt(up);                 // ось Z звена смотрит вдоль цепи
        tmp.rotateX(Math.PI / 2);       // вытянутая ось звена — вдоль цепи
        if (i % 2) tmp.rotateY(Math.PI / 2); // каждое второе звено повёрнуто: звенья сцеплены
        tmp.scale.setScalar(LINK_SCALE);
        tmp.updateMatrix();
        chain.setMatrixAt(i, tmp.matrix);
      }
      chain.instanceMatrix.needsUpdate = true;
    }

    // 3. Ядро скролл-истории: огранённый кристалл в хромовом кольце
    const core = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.25, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xb4bccb, metalness: 1, roughness: 0.03, flatShading: true,
        clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.55, iridescenceIOR: 1.5
      })
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.05, 16, 160), chrome);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.025, 12, 160), chrome);
    ring.rotation.x = Math.PI / 2.4;
    ring2.rotation.x = Math.PI / 1.7;
    core.add(gem, ring, ring2);
    core.visible = false;
    scene.add(core);

    // Состояние прокрутки
    const story = document.getElementById("story");
    const hero = document.querySelector(".hiro-hero");
    const lightTarget = new THREE.Color(0x50dcff);
    let visW = 10, visH = 6, isNarrow = false;

    function layout() {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      visW = visH * camera.aspect;
      isNarrow = w < 760;
      if (word.userData.width) {
        const s = Math.min((visW * (isNarrow ? 0.74 : 0.6)) / word.userData.width, 2.3);
        word.scale.setScalar(s);
      }
      core.scale.setScalar(isNarrow ? 0.62 : 0.9);
    }
    window.addEventListener("resize", () => { layout(); renderOnce(); });
    layout();

    // Цвет света — из data-light ближайшего к центру экрана блока
    const lightBlocks = [...document.querySelectorAll("[data-light]")];
    function pickLight() {
      const mid = window.innerHeight / 2;
      let best = null;
      for (const el of lightBlocks) {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) best = el;
      }
      if (best) lightTarget.set(best.dataset.light);
    }

    function storyProgress() {
      if (!story) return -1;
      const r = story.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      if (r.top > window.innerHeight || r.bottom < 0) return -1;
      return Math.min(1, Math.max(0, -r.top / total));
    }

    let time = 0;
    function update(dt) {
      time += dt;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      const sy = window.scrollY / window.innerHeight;

      // Слово: уходит вверх при прокрутке и следит за курсором
      word.position.y = (isNarrow ? 0.9 : 0.95) + sy * visH * 0.55;
      word.rotation.y = pointer.x * 0.35 + Math.sin(time * 0.4) * 0.05;
      word.rotation.x = pointer.y * 0.18;
      word.visible = sy < 1.6;

      // Цепь «протягивается» при прокрутке
      placeChain((sy * 0.045 + time * 0.004) % 1);

      // Ядро: появляется в истории, один оборот за всю историю
      const p = storyProgress();
      const sr = story ? story.getBoundingClientRect() : null;
      const gone = sr && sr.bottom < window.innerHeight ? 1 - sr.bottom / window.innerHeight : 0;
      chain.position.y = isNarrow ? sy * visH * 0.9 : gone * visH * 1.4;
      chain.visible = !sr || sr.bottom > -window.innerHeight * 0.2;
      core.visible = p >= 0;
      if (p >= 0) {
        const r = story.getBoundingClientRect();
        const enter = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight));
        const exit = r.bottom < window.innerHeight ? 1 - r.bottom / window.innerHeight : 0;
        core.position.x = isNarrow ? 0 : visW * 0.14;
        core.position.y = (isNarrow ? -visH * 0.17 : 0) - (1 - enter) * visH * 0.7 + exit * visH * 0.8;
        gem.rotation.y = p * Math.PI * 2 + time * 0.15;
        gem.rotation.x = Math.sin(p * Math.PI) * 0.6;
        ring.rotation.z = p * Math.PI * 1.5;
        ring2.rotation.z = -p * Math.PI;
        core.rotation.y = pointer.x * 0.25;
        core.rotation.x = pointer.y * 0.15;
      }

      // Свет плавно перетекает к цвету текущего блока
      pickLight();
      rim.color.lerp(lightTarget, 0.05);
      fill.color.lerp(lightTarget, 0.05);
      camera.position.x = pointer.x * 0.35;
      camera.position.y = -pointer.y * 0.2;
      camera.lookAt(0, 0, 0);
    }

    function renderOnce() { update(0); renderer.render(scene, camera); }
    run(update, () => renderer.render(scene, camera), renderOnce, host);
  }

  /* ---------- главная: хромовая H между руками, вращается вокруг своей оси ---------- */
  function buildSpinningH(THREE, RoomEnvironment, TextGeometry, font) {
    const box = document.getElementById("creationH");
    if (!box) return;
    const { renderer, scene } = makeRenderer(THREE, RoomEnvironment, box);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0, 6);
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(-3, 4, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x50dcff, 40, 20, 1.5);
    rim.position.set(2, 1, -3);
    scene.add(rim);
    const warm = new THREE.PointLight(0xffd7a8, 18, 20, 1.6);
    warm.position.set(-2.5, -1.5, 2.5);
    scene.add(warm);

    const geo = new TextGeometry("H", {
      font, size: 1.5, height: 0.5, depth: 0.5, curveSegments: 8,
      bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.045, bevelSegments: 6
    });
    geo.center();
    const h = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe3e8f1, metalness: 1, roughness: 0.14 }));
    scene.add(h);
    function layout() {
      const w = box.clientWidth, hgt = box.clientHeight;
      if (!w || !hgt) return;
      renderer.setSize(w, hgt, false);
      camera.aspect = w / hgt;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", () => { layout(); renderOnce(); });
    layout();
    box.classList.add("is-3d");

    let time = 0;
    function update(dt) {
      time += dt;
      h.rotation.y = time * 1.4;                    // постоянное вращение
      h.rotation.x = Math.sin(time * 0.8) * 0.12;   // лёгкое покачивание
      h.position.y = Math.sin(time * 1.1) * 0.06;   // будто парит
    }
    function renderOnce() { update(reduceMotion ? 0.6 : 0); renderer.render(scene, camera); }
    renderOnce();
    runVisible(update, () => renderer.render(scene, camera), renderOnce, box);
  }

  /* ---------- внутренние страницы: эмблема раздела ---------- */
  function buildEmblem(THREE, RoomEnvironment) {
    const { renderer, scene } = makeRenderer(THREE, RoomEnvironment, host);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0, 7.6);
    const accent = new THREE.Color(cssColor("--acc", "#50dcff"));

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(-3, 4, 5);
    scene.add(key);
    const rim = new THREE.PointLight(accent, 45, 20, 1.5);
    rim.position.set(2.5, 1.5, -2.5);
    scene.add(rim);
    const under = new THREE.PointLight(accent, 18, 20, 1.6);
    under.position.set(-2, -3, 2);
    scene.add(under);

    const shapes = {
      works: () => new THREE.IcosahedronGeometry(1.25, 0),
      models: () => new THREE.TorusKnotGeometry(0.85, 0.3, 200, 28, 2, 3),
      figma: () => new THREE.TorusGeometry(1, 0.38, 32, 96),
      ux: () => new THREE.OctahedronGeometry(1.35, 0),
      tech: () => new THREE.DodecahedronGeometry(1.25, 0),
      feedback: () => new THREE.SphereGeometry(1.15, 64, 48),
      admin: () => new THREE.BoxGeometry(1.6, 1.6, 1.6)
    };
    const make = shapes[document.body.dataset.section] || shapes.works;
    const mesh = new THREE.Mesh(make(), new THREE.MeshPhysicalMaterial({
      color: 0xe6eaf2, metalness: 1, roughness: 0.14,
      flatShading: !["models", "figma", "feedback"].includes(document.body.dataset.section),
      clearcoat: 1, clearcoatRoughness: 0.08
    }));
    scene.add(mesh);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.02, 10, 160),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.2 }));
    halo.rotation.x = Math.PI / 2.3;
    scene.add(halo);

    function layout() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", () => { layout(); renderOnce(); });
    layout();
    root.classList.add("has-3d");

    // Тема меняет цвет акцента — подхватываем
    new MutationObserver(() => {
      accent.set(cssColor("--acc", "#50dcff"));
      rim.color.copy(accent); under.color.copy(accent);
      renderOnce();
    }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    let time = 0;
    function update(dt) {
      time += dt;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      mesh.rotation.y = time * 0.35 + pointer.x * 0.5;
      mesh.rotation.x = time * 0.18 + pointer.y * 0.3;
      halo.rotation.z = time * 0.2;
      mesh.position.y = Math.sin(time * 0.9) * 0.08;
    }
    function renderOnce() { update(0); renderer.render(scene, camera); }
    renderOnce();
    run(update, () => renderer.render(scene, camera), renderOnce, host);
  }

  function runVisible(update, draw, renderOnce, el) {
    if (reduceMotion) { renderOnce(); return; }
    let visible = false, last = 0, raf = 0;
    const loop = now => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now; update(dt); draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(el);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }

  /* ---------- цикл: рисуем только когда сцена видна и вкладка активна ---------- */
  function run(update, draw, renderOnce, el) {
    if (reduceMotion) {
      renderOnce();
      window.addEventListener("scroll", renderOnce, { passive: true });
      return;
    }
    let visible = true, last = performance.now(), raf = 0;
    const loop = now => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      update(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    if (!isHome && "IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(el);
    }
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    start();
  }
})();
