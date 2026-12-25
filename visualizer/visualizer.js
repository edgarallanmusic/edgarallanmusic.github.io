/* Portada (mode 1) with the EAM palette.
   Drawing routines are the artist's, kept so the picture matches.
   Public page: playlist audio, idle breath, play and fullscreen only. */
(function () {
  "use strict";

  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d", { alpha: false });
  const playBtn = document.getElementById("play");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const muteBtn = document.getElementById("mute");
  const volumeInput = document.getElementById("volume");
  const fsBtn = document.getElementById("full");
  const listBtn = document.getElementById("list-toggle");
  const lyricsBtn = document.getElementById("lyrics-toggle");
  const lyricsBox = document.getElementById("lyrics");
  const trackPanel = document.getElementById("tracklist");
  const trackBody = document.getElementById("tracklist-body");
  const controls = document.getElementById("controls");
  const audioEl = document.getElementById("track");
  const timelineEl = document.getElementById("timeline");
  const seekEl = document.getElementById("tl-seek");
  const waveCanvas = document.getElementById("tl-wave");
  const playheadEl = document.getElementById("tl-playhead");
  const hoverEl = document.getElementById("tl-hover");
  const tipEl = document.getElementById("tl-tip");
  const tipTimeEl = document.getElementById("tl-tip-time");
  const tipLineEl = document.getElementById("tl-tip-line");
  const elapsedEl = document.getElementById("tl-elapsed");
  const totalEl = document.getElementById("tl-total");

  const PALETTES = {
    eam: {
      carbon: "#0B0A09", carbonHi: "#1A1714", smoke: "#8A8174",
      cream: "#E8DCC0", amber: "#E0A24A", core: "#FFD890",
      wine: "#6B1A24", wineDeep: "#3A0D14"
    }
  };
  let pal = PALETTES.eam;

  const BANNER = {
    w: 1920, h: 1080,
    flameX: 275 / 2560, flameY: 600 / 1440,
    flameTipY: 0.385, flameBaseY: 0.45,
    eyeX: 1858 / 2560, eyeY: 193 / 1440,
    voidX: 1200 / 2560, voidY: 560 / 1440,
    ringR: 260 / 2560,
    vertFocusX: 0.22, vertFocusY: 0.42,
    vertVoidX: 0.30, vertVoidY: 0.36
  };

  const SPEC_MIN_HZ = 30;
  const SPEC_MAX_HZ = 12000;
  const SPEC_BANDS = 96;
  let waveBands = SPEC_BANDS;
  const specBands = new Float32Array(SPEC_BANDS);
  const specFloor = new Float32Array(SPEC_BANDS);
  const specPeak = new Float32Array(SPEC_BANDS);
  const specTmp = new Float32Array(SPEC_BANDS);
  for (let i = 0; i < SPEC_BANDS; i++) specPeak[i] = 0.15;

  const FILM_PATH = [[0.04, 0.67], [0.03911111111111111, 0.6755555555555556], [0.03822222222222223, 0.6811111111111111], [0.037333333333333336, 0.6866666666666668], [0.036444444444444446, 0.6922222222222223], [0.035555555555555556, 0.6977777777777778], [0.034666666666666665, 0.7033333333333334], [0.03377777777777778, 0.7088888888888889], [0.03288888888888889, 0.7144444444444444], [0.032, 0.72], [0.03111111111111111, 0.7255555555555555], [0.030222222222222223, 0.731111111111111], [0.029333333333333333, 0.7366666666666666], [0.028444444444444446, 0.7422222222222222], [0.027555555555555555, 0.7477777777777778], [0.026666666666666665, 0.7533333333333333], [0.025777777777777778, 0.7588888888888888], [0.024888888888888887, 0.7644444444444444], [0.024, 0.77], [0.024888888888888887, 0.7755555555555556], [0.025777777777777778, 0.7811111111111111], [0.026666666666666665, 0.7866666666666666], [0.027555555555555555, 0.7922222222222222], [0.028444444444444446, 0.7977777777777777], [0.029333333333333333, 0.8033333333333333], [0.030222222222222223, 0.8088888888888889], [0.03111111111111111, 0.8144444444444444], [0.032, 0.82], [0.03288888888888889, 0.8255555555555555], [0.03377777777777778, 0.8311111111111111], [0.034666666666666665, 0.8366666666666667], [0.035555555555555556, 0.8422222222222222], [0.036444444444444446, 0.8477777777777777], [0.037333333333333336, 0.8533333333333333], [0.03822222222222223, 0.8588888888888888], [0.03911111111111111, 0.8644444444444445], [0.04, 0.87], [0.04294117647058824, 0.8720588235294118], [0.04588235294117647, 0.8741176470588236], [0.04882352941176471, 0.8761764705882353], [0.051764705882352935, 0.8782352941176471], [0.05470588235294118, 0.8802941176470588], [0.057647058823529405, 0.8823529411764706], [0.060588235294117644, 0.8844117647058823], [0.06352941176470588, 0.8864705882352941], [0.06647058823529411, 0.8885294117647059], [0.06941176470588235, 0.8905882352941177], [0.07235294117647059, 0.8926470588235295], [0.07529411764705882, 0.8947058823529412], [0.07823529411764704, 0.8967647058823529], [0.08117647058823528, 0.8988235294117647], [0.08411764705882352, 0.9008823529411765], [0.08705882352941176, 0.9029411764705882], [0.09, 0.905], [0.09305555555555554, 0.9030555555555556], [0.0961111111111111, 0.9011111111111112], [0.09916666666666665, 0.8991666666666667], [0.10222222222222221, 0.8972222222222223], [0.10527777777777776, 0.8952777777777778], [0.10833333333333332, 0.8933333333333334], [0.1113888888888889, 0.8913888888888888], [0.11444444444444443, 0.8894444444444444], [0.11749999999999998, 0.8875], [0.12055555555555555, 0.8855555555555555], [0.12361111111111112, 0.8836111111111111], [0.12666666666666665, 0.8816666666666666], [0.1297222222222222, 0.8797222222222222], [0.13277777777777777, 0.8777777777777778], [0.13583333333333333, 0.8758333333333334], [0.1388888888888889, 0.8738888888888888], [0.14194444444444443, 0.8719444444444444], [0.168, 0.7], [0.16893333333333335, 0.6946666666666667], [0.16986666666666667, 0.6893333333333332], [0.1708, 0.6839999999999999], [0.17173333333333335, 0.6786666666666665], [0.1726666666666667, 0.6733333333333332], [0.1736, 0.6679999999999999], [0.17453333333333335, 0.6626666666666666], [0.17546666666666666, 0.6573333333333333], [0.1764, 0.6519999999999999], [0.17733333333333332, 0.6466666666666666], [0.17826666666666666, 0.6413333333333333], [0.17919999999999997, 0.6359999999999999], [0.1801333333333333, 0.6306666666666666], [0.18106666666666665, 0.6253333333333333], [0.182, 0.62], [0.1829285714285714, 0.6146428571428572], [0.18385714285714286, 0.6092857142857142], [0.18478571428571428, 0.6039285714285714], [0.1857142857142857, 0.5985714285714286], [0.18664285714285714, 0.5932142857142857], [0.18757142857142856, 0.5878571428571429], [0.1885, 0.5825], [0.18942857142857145, 0.5771428571428572], [0.19035714285714286, 0.5717857142857143], [0.1912857142857143, 0.5664285714285714], [0.19221428571428573, 0.5610714285714286], [0.19314285714285714, 0.5557142857142858], [0.1940714285714286, 0.5503571428571429], [0.13, 0.8899999999999999], [0.13304347826086957, 0.8880434782608695], [0.13608695652173913, 0.8860869565217391], [0.1391304347826087, 0.8841304347826087], [0.14217391304347826, 0.8821739130434781], [0.14521739130434783, 0.8802173913043478], [0.1482608695652174, 0.8782608695652173], [0.15130434782608698, 0.8763043478260869], [0.15434782608695652, 0.8743478260869564], [0.15739130434782608, 0.8723913043478261], [0.16043478260869565, 0.8704347826086956], [0.16347826086956524, 0.8684782608695651], [0.16652173913043478, 0.8665217391304348], [0.16956521739130434, 0.8645652173913043], [0.1726086956521739, 0.8626086956521738], [0.1756521739130435, 0.8606521739130435], [0.17869565217391306, 0.858695652173913], [0.1817391304347826, 0.8567391304347826], [0.18478260869565216, 0.854782608695652], [0.18782608695652175, 0.8528260869565217], [0.1908695652173913, 0.8508695652173912], [0.19391304347826085, 0.8489130434782608], [0.19695652173913042, 0.8469565217391305], [0.2, 0.845], [0.2032, 0.8442], [0.2064, 0.8433999999999999], [0.2096, 0.8426], [0.21280000000000002, 0.8418], [0.21600000000000003, 0.841], [0.2192, 0.8402], [0.22240000000000001, 0.8393999999999999], [0.22560000000000002, 0.8386], [0.22880000000000003, 0.8378], [0.23200000000000004, 0.837], [0.23520000000000002, 0.8361999999999999], [0.23840000000000003, 0.8353999999999999], [0.24160000000000004, 0.8346], [0.24480000000000005, 0.8338], [0.248, 0.833], [0.25120000000000003, 0.8321999999999999], [0.25440000000000007, 0.8313999999999999], [0.2576, 0.8306], [0.26080000000000003, 0.8298], [0.264, 0.829], [0.2672, 0.8281999999999999], [0.27040000000000003, 0.8273999999999999], [0.2736, 0.8266000000000001], [0.27680000000000005, 0.8258], [0.28, 0.825], [0.2832, 0.8241999999999999], [0.28640000000000004, 0.8233999999999999], [0.2896, 0.8226000000000001], [0.2928, 0.8218000000000001], [0.296, 0.821], [0.2992, 0.8201999999999999], [0.3024, 0.8193999999999999], [0.3056, 0.8186000000000001], [0.3088, 0.8178000000000001], [0.312, 0.8170000000000001], [0.31520000000000004, 0.8162], [0.3184, 0.8153999999999999], [0.3216, 0.8146000000000001], [0.3248, 0.8138000000000001], [0.32799999999999996, 0.8130000000000001], [0.3312, 0.8122], [0.3344, 0.8114], [0.3376, 0.8106000000000001], [0.3408, 0.8098000000000001], [0.344, 0.809], [0.34719999999999995, 0.8082], [0.35039999999999993, 0.8074], [0.35359999999999997, 0.8066000000000001], [0.35679999999999995, 0.8058000000000001], [0.36, 0.805], [0.36319999999999997, 0.8042], [0.36639999999999995, 0.8034], [0.3696, 0.8026000000000001], [0.37279999999999996, 0.8018000000000001], [0.376, 0.801], [0.3792, 0.8002], [0.38239999999999996, 0.7994], [0.3856, 0.7986000000000001], [0.3888, 0.7978000000000001], [0.392, 0.797], [0.3952, 0.7962], [0.3984, 0.7954], [0.4016, 0.7946000000000001], [0.4048, 0.7938000000000001], [0.40800000000000003, 0.793], [0.4112, 0.7922], [0.4144, 0.7914], [0.4176, 0.7906000000000001], [0.4208, 0.7898000000000001], [0.42400000000000004, 0.789], [0.4272, 0.7882], [0.4304, 0.7874], [0.43360000000000004, 0.7866000000000001], [0.4368, 0.7858], [0.44000000000000006, 0.785], [0.44318181818181823, 0.7840909090909092], [0.4463636363636364, 0.7831818181818182], [0.4495454545454546, 0.7822727272727273], [0.45272727272727276, 0.7813636363636364], [0.45590909090909093, 0.7804545454545455], [0.4590909090909091, 0.7795454545454545], [0.4622727272727273, 0.7786363636363637], [0.46545454545454545, 0.7777272727272728], [0.46863636363636363, 0.7768181818181819], [0.4718181818181818, 0.7759090909090909], [0.475, 0.775], [0.47818181818181815, 0.7740909090909092], [0.4813636363636363, 0.7731818181818181], [0.48454545454545456, 0.7722727272727272], [0.4877272727272727, 0.7713636363636364], [0.4909090909090909, 0.7704545454545455], [0.494090909090909, 0.7695454545454544], [0.49727272727272726, 0.7686363636363636], [0.5004545454545454, 0.7677272727272727], [0.5036363636363637, 0.7668181818181818], [0.5068181818181818, 0.7659090909090908], [0.52, 0.7900000000000001], [0.5218421052631579, 0.7852631578947369], [0.5236842105263159, 0.7805263157894738], [0.5255263157894737, 0.7757894736842106], [0.5273684210526316, 0.7710526315789475], [0.5292105263157895, 0.7663157894736843], [0.5310526315789474, 0.761578947368421], [0.5328947368421053, 0.756842105263158], [0.5347368421052632, 0.7521052631578947], [0.5365789473684212, 0.7473684210526317], [0.5384210526315789, 0.7426315789473684], [0.5402631578947369, 0.7378947368421052], [0.5421052631578948, 0.7331578947368421], [0.5439473684210527, 0.7284210526315789], [0.5457894736842106, 0.7236842105263158], [0.5476315789473685, 0.7189473684210526], [0.5494736842105263, 0.7142105263157894], [0.5513157894736842, 0.7094736842105263], [0.5531578947368422, 0.7047368421052631], [0.555, 0.7], [0.5557727272727273, 0.6945454545454545], [0.5565454545454547, 0.689090909090909], [0.5573181818181819, 0.6836363636363636], [0.5580909090909091, 0.6781818181818181], [0.5588636363636363, 0.6727272727272726], [0.5596363636363637, 0.6672727272727272], [0.560409090909091, 0.6618181818181817], [0.5611818181818182, 0.6563636363636363], [0.5619545454545455, 0.6509090909090909], [0.5627272727272727, 0.6454545454545454], [0.5635, 0.6399999999999999], [0.5642727272727273, 0.6345454545454545], [0.5650454545454545, 0.629090909090909], [0.5658181818181818, 0.6236363636363637], [0.5665909090909091, 0.6181818181818182], [0.5673636363636364, 0.6127272727272727], [0.5681363636363637, 0.6072727272727272], [0.5689090909090909, 0.6018181818181817], [0.5696818181818182, 0.5963636363636363], [0.5704545454545454, 0.5909090909090909], [0.5712272727272727, 0.5854545454545454], [0.572, 0.58], [0.5728125, 0.574375], [0.573625, 0.56875], [0.5744374999999999, 0.563125], [0.5752499999999999, 0.5575], [0.5760625, 0.551875], [0.576875, 0.5462499999999999], [0.5776874999999999, 0.540625], [0.5785, 0.535], [0.5793125, 0.5293749999999999], [0.580125, 0.52375], [0.5809374999999999, 0.5181250000000001], [0.58175, 0.5125], [0.5825625, 0.506875], [0.583375, 0.50125], [0.5841875, 0.49562500000000004], [0.585, 0.49], [0.5875, 0.4865625], [0.59, 0.483125], [0.5925, 0.4796875], [0.595, 0.47624999999999995], [0.5974999999999999, 0.4728125], [0.6, 0.469375], [0.6024999999999999, 0.4659375], [0.605, 0.4625], [0.6075, 0.4590625], [0.61, 0.455625], [0.6125, 0.45218749999999996], [0.615, 0.44875000000000004], [0.6174999999999999, 0.4453125], [0.62, 0.44187499999999996], [0.6224999999999999, 0.43843750000000004], [0.625, 0.435], [0.628095238095238, 0.434047619047619], [0.6311904761904762, 0.4330952380952381], [0.6342857142857142, 0.4321428571428571], [0.6373809523809524, 0.4311904761904762], [0.6404761904761904, 0.4302380952380952], [0.6435714285714286, 0.42928571428571427], [0.6466666666666667, 0.4283333333333333], [0.6497619047619048, 0.4273809523809524], [0.6528571428571428, 0.4264285714285714], [0.655952380952381, 0.4254761904761905], [0.659047619047619, 0.4245238095238095], [0.6621428571428571, 0.4235714285714286], [0.6652380952380952, 0.4226190476190476], [0.6683333333333332, 0.4216666666666667], [0.6714285714285714, 0.4207142857142857], [0.6745238095238095, 0.4197619047619048], [0.6776190476190476, 0.4188095238095238], [0.6807142857142857, 0.4178571428571429], [0.6838095238095238, 0.4169047619047619], [0.6869047619047619, 0.415952380952381], [0.69, 0.41500000000000004], [0.693125, 0.4140625], [0.6962499999999999, 0.41312499999999996], [0.699375, 0.41218750000000004], [0.7024999999999999, 0.41125], [0.705625, 0.4103125], [0.70875, 0.409375], [0.7118749999999999, 0.4084375], [0.7150000000000001, 0.4075], [0.718125, 0.40656250000000005], [0.7212500000000001, 0.405625], [0.724375, 0.4046875], [0.7275, 0.40375], [0.7306250000000001, 0.40281249999999996], [0.73375, 0.40187500000000004], [0.7368750000000001, 0.4009375], [0.905, 0.325], [0.9075000000000001, 0.32875], [0.9100000000000001, 0.3325], [0.9125, 0.33625], [0.915, 0.34], [0.9175000000000001, 0.34375], [0.9199999999999999, 0.3475], [0.9225, 0.35125], [0.925, 0.355], [0.9275, 0.35875], [0.93, 0.3625], [0.9324999999999999, 0.36624999999999996], [0.9349999999999999, 0.37], [0.9375, 0.37375], [0.9399999999999998, 0.3775], [0.9424999999999999, 0.38125], [0.945, 0.385], [0.946, 0.3905882352941176], [0.9469999999999998, 0.3961764705882353], [0.9479999999999998, 0.4017647058823529], [0.9489999999999998, 0.40735294117647053], [0.95, 0.41294117647058826], [0.951, 0.41852941176470587], [0.952, 0.4241176470588235], [0.953, 0.42970588235294116], [0.954, 0.4352941176470588], [0.9549999999999998, 0.4408823529411764], [0.9559999999999998, 0.44647058823529406], [0.9569999999999999, 0.45205882352941174], [0.958, 0.4576470588235294], [0.959, 0.463235294117647], [0.96, 0.46882352941176464], [0.961, 0.4744117647058823], [0.962, 0.4799999999999999], [0.9611764705882353, 0.48558823529411754], [0.9603529411764706, 0.49117647058823527], [0.9595294117647057, 0.4967647058823529], [0.9587058823529411, 0.5023529411764704], [0.9578823529411764, 0.5079411764705882], [0.9570588235294117, 0.5135294117647058], [0.9562352941176471, 0.5191176470588235], [0.9554117647058824, 0.5247058823529411], [0.9545882352941175, 0.5302941176470587], [0.9537647058823528, 0.5358823529411764], [0.9529411764705882, 0.541470588235294], [0.9521176470588235, 0.5470588235294117], [0.9512941176470588, 0.5526470588235294], [0.9504705882352942, 0.5582352941176469], [0.9496470588235294, 0.5638235294117646], [0.9488235294117647, 0.5694117647058823]];

  const bannerImg = new Image();
  const smokeImg = new Image();
  const filmImg = new Image();
  const grainImg = new Image();
  let assetsReady = 0;
  function onAsset() { assetsReady++; }
  bannerImg.onload = onAsset;
  smokeImg.onload = onAsset;
  filmImg.onload = onAsset;
  grainImg.onload = onAsset;
  bannerImg.src = "assets/banner.webp";
  smokeImg.src = "assets/smoke.webp";
  filmImg.src = "assets/film.webp";
  grainImg.src = "assets/grain.webp";

  let W = 1920, H = 1080, dpr = 1;
  let quality = 1;
  let smokeStrip = 5;
  let layoutPad = 0;
  let audioCtx = null, analyser = null, sourceNode = null, gainNode = null;
  let freq = null, timeDom = null;
  let running = false, raf = 0, lastT = 0;
  const mode = 0;
  const sensitivity = 1;
  let bannerRect = { x: 0, y: 0, w: 0, h: 0, scale: 1 };
  let reducedMotion = false;
  try {
    reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = function () { reducedMotion = mq.matches; };
    if (mq.addEventListener) mq.addEventListener("change", onMotion);
    else if (mq.addListener) mq.addListener(onMotion);
  } catch (e) {}

  const MAX_PARTICLES = 80;
  const particles = [];

  const bands = {
    bass: 0, mid: 0, high: 0, energy: 0, rms: 0,
    sBass: 0, sMid: 0, sHigh: 0, sEnergy: 0, sRms: 0
  };
  let prevBassRaw = 0;
  const FLUX_CAP = 128;
  const fluxWin = new Array(FLUX_CAP);
  for (let i = 0; i < FLUX_CAP; i++) fluxWin[i] = { t: 0, v: 0 };
  let fluxHead = 0, fluxCount = 0;
  let avgEnergy = 0.02;
  let lastBeat = 0;
  let lastWineFlash = 0;
  let beatFlash = 0;
  let wineVignette = 0;
  let eyeGlow = 0;
  let wing = 0;
  let flameFlicker = 0;
  let pulse = 0;
  let vignettePulse = 0;
  let bpm = 66;
  const beatIntervals = [];
  let t0 = performance.now();
  let smokeScroll = 0;
  let filmSweep = 0;
  let filmFlicker = 0;
  let slitShake = 0;
  let hiddenPause = false;
  let drawnFrames = 0;
  let workSum = 0;
  let workN = 0;
  const workRing = new Float32Array(240);
  let workRingN = 0;
  let workRingI = 0;
  const recLayout = null;

  const playlist = [];
  let trackIndex = 0;
  let showTrackArt = false;
  let assignedSrc = "";
  let listOpen = false;
  let volume = 1;
  let muted = false;
  let lastNonZero = 1;
  let hideTimer = 0;
  let timelineHold = false;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function envFollow(cur, target, atk, rel) {
    const k = target > cur ? atk : rel;
    return cur + (target - cur) * k;
  }
  function envFollowDt(cur, target, atk, rel, dt) {
    const k = target > cur ? atk : rel;
    const step = 1 - Math.pow(1 - k, (dt || (1 / 60)) * 60);
    return cur + (target - cur) * step;
  }
  const hexCache = Object.create(null);
  function hexRgb(hex) {
    let cached = hexCache[hex];
    if (!cached) {
      const h = hex.replace("#", "");
      cached = hexCache[hex] = [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16)
      ];
    }
    return cached;
  }
  function rgba(hex, a) {
    const c = hexRgb(hex);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }

    function fillLogSpectrum(dt) {
      if (!analyser || !freq || !audioCtx) {
        specBands.fill(0);
        return;
      }
      const nBins = freq.length;
      const nyquist = audioCtx.sampleRate / 2;
      const hzPerBin = nyquist / nBins;
      const minBin = Math.max(1, Math.ceil(SPEC_MIN_HZ / hzPerBin)); // skip DC + sub-30 Hz
      const maxHz = Math.min(SPEC_MAX_HZ, nyquist * 0.98);
      const logMin = Math.log(SPEC_MIN_HZ);
      const logRange = Math.log(maxHz) - logMin;
      const n = waveBands;
      for (let i = 0; i < n; i++) {
        const f0 = Math.exp(logMin + logRange * (i / n));
        const f1 = Math.exp(logMin + logRange * ((i + 1) / n));
        const b0 = Math.max(minBin, Math.floor(f0 / hzPerBin));
        const b1 = Math.min(nBins, Math.ceil(f1 / hzPerBin));
        let s = 0, c = 0;
        for (let b = b0; b < b1; b++) { s += freq[b]; c++; }
        if (!c && b0 < nBins) { s = freq[b0]; c = 1; }
        const raw = c ? s / (c * 255) : 0;
        if (specFloor[i] <= 1e-6) specFloor[i] = raw * 0.4;
        const scale = (dt || (1 / 60)) * 60;
        const down = 1 - Math.pow(1 - 0.06, scale);
        const up = 1 - Math.pow(1 - 0.0012, scale);
        if (raw < specFloor[i]) specFloor[i] += (raw - specFloor[i]) * down;
        else specFloor[i] += (raw - specFloor[i]) * up;
        specPeak[i] = Math.max(raw, specPeak[i] * Math.pow(0.993, scale));
        const denom = Math.max(0.07, specPeak[i] - specFloor[i]);
        specBands[i] = clamp((raw - specFloor[i] * 1.08) / denom, 0, 1);
      }
      // circular seam: blend first/last so 12 o'clock is not a hard join
      const a0 = specBands[0], a1 = specBands[1], b0 = specBands[n - 1], b1 = specBands[n - 2];
      const seam = (a0 + b0) * 0.5;
      specBands[0] = a0 * 0.5 + seam * 0.5;
      specBands[n - 1] = b0 * 0.5 + seam * 0.5;
      specBands[1] = a1 * 0.7 + specBands[0] * 0.3;
      specBands[n - 2] = b1 * 0.7 + specBands[n - 1] * 0.3;
      specTmp.set(specBands);
      for (let i = 0; i < n; i++) {
        const prev = specTmp[(i - 1 + n) % n];
        const next = specTmp[(i + 1) % n];
        specBands[i] = prev * 0.15 + specTmp[i] * 0.7 + next * 0.15;
      }
    }

    function bandAvgHz(lo, hi) {
      if (!freq || !audioCtx) return 0;
      const nBins = freq.length;
      const nyquist = audioCtx.sampleRate / 2;
      const hzPerBin = nyquist / nBins;
      const minBin = Math.max(1, Math.ceil(SPEC_MIN_HZ / hzPerBin));
      const a = Math.max(minBin, Math.floor(lo / hzPerBin));
      const b = Math.min(nBins, Math.ceil(hi / hzPerBin));
      if (b <= a) return 0;
      let s = 0, c = 0;
      for (let i = a; i < b; i++) { s += freq[i]; c++; }
      return c ? s / (c * 255) : 0;
    }

    function analyse(dt) {
      if (!analyser) return;
      analyser.getByteFrequencyData(freq);
      analyser.getByteTimeDomainData(timeDom);
      fillLogSpectrum(dt);

      const bass = bandAvgHz(30, 150);
      const mid = bandAvgHz(300, 2000);
      const high = bandAvgHz(4000, 12000);

      let rms = 0;
      for (let i = 0; i < timeDom.length; i++) {
        const v = (timeDom[i] - 128) / 128;
        rms += v * v;
      }
      rms = Math.sqrt(rms / timeDom.length);

      const energy = bass * 0.62 + mid * 0.28 + rms * 0.35;
      const flux = Math.max(0, bass - prevBassRaw);
      prevBassRaw = bass;
      const now = performance.now();
      const slot = fluxWin[fluxHead];
      slot.t = now;
      slot.v = flux;
      fluxHead = (fluxHead + 1) % FLUX_CAP;
      if (fluxCount < FLUX_CAP) fluxCount++;
      let fluxSum = 0, fluxN = 0;
      for (let i = 0; i < fluxCount; i++) {
        const item = fluxWin[(fluxHead - 1 - i + FLUX_CAP) % FLUX_CAP];
        if (now - item.t > 1000) break;
        fluxSum += item.v;
        fluxN++;
      }
      const fluxAvg = fluxN ? fluxSum / fluxN : 0.001;

      bands.bass = bass; bands.mid = mid; bands.high = high;
      bands.energy = energy; bands.rms = rms;
      bands.sBass = envFollowDt(bands.sBass, bass, 0.5, 0.08, dt);
      bands.sMid = envFollowDt(bands.sMid, mid, 0.5, 0.08, dt);
      bands.sHigh = envFollowDt(bands.sHigh, high, 0.5, 0.08, dt);
      bands.sEnergy = envFollowDt(bands.sEnergy, energy, 0.5, 0.08, dt);
      bands.sRms = envFollowDt(bands.sRms, rms, 0.5, 0.08, dt);

      avgEnergy = lerp(avgEnergy, energy, 0.045);
      const thresh = Math.max(0.012, fluxAvg * 1.4);
      if (flux > thresh && bass > 0.05 && now - lastBeat > 170) {
        const interval = now - lastBeat;
        lastBeat = now;
        if (interval > 200 && interval < 2000) {
          beatIntervals.push(interval);
          if (beatIntervals.length > 8) beatIntervals.shift();
          let acc = 0;
          for (let i = 0; i < beatIntervals.length; i++) acc += beatIntervals[i];
          bpm = clamp(60000 / (acc / beatIntervals.length), 40, 200);
        }
        onBeat(flux / Math.max(0.008, fluxAvg));
      }

      beatFlash = Math.max(0, beatFlash - dt * 2.6);
      wineVignette = Math.max(0, wineVignette - dt / 0.6);
      vignettePulse = Math.max(0, vignettePulse - dt / 0.6);
      eyeGlow = Math.max(0, eyeGlow - dt / 0.25);
      filmFlicker = Math.max(0, filmFlicker - dt * 30);
      slitShake = Math.max(0, slitShake - dt * 8);
      pulse = lerp(pulse, 0, 1 - Math.pow(0.0008, dt));
      wing = lerp(wing, 0, 1 - Math.pow(0.08, dt));
      const flickT = (Math.random() - 0.5) * (0.2 + bands.sMid * 0.5);
      flameFlicker = envFollowDt(flameFlicker, flickT, 0.5, 0.08, dt);
    }

  function onBeat(strength) {
    const s = clamp(strength, 0.6, 2.4);
    beatFlash = Math.min(1, 0.42 + s * 0.18);
    pulse = Math.min(1, pulse + 0.45 + s * 0.15);
    wing = Math.min(1, 0.55 + s * 0.35);
    eyeGlow = 1;
    slitShake = 1;
    vignettePulse = 1;
    filmFlicker = 2;
    const now = performance.now();
    if (!reducedMotion && now - lastWineFlash > 1500) {
      lastWineFlash = now;
      wineVignette = 1;
    }
    const n = Math.min(8, 3 + (s * 3) | 0);
    for (let i = 0; i < n; i++) spawnParticle(true);
  }

    function spawnParticle(emberForce) {
      const cap = isPhone() ? 28 : MAX_PARTICLES;
      if (particles.length >= cap) {
        if (isPhone()) return;
        particles.shift();
      }
      const high = bands.sHigh;
      const ember = emberForce || Math.random() < 0.35 + high * 0.5;
      const fp = getFlamePos();
      const sc = mode <= 3 ? Math.max(0.55, (bannerRect.h || H) / 1080) : 1;
      particles.push({
        x: fp.baseX + rand(-8, 8) * sc,
        y: fp.baseY - rand(4, 16) * sc,
        vx: rand(-10, 10) * sc,
        vy: (ember ? rand(-46, -22) : rand(-32, -14)) * sc,
        life: 1,
        decay: ember ? rand(1 / 3, 1 / 1.5) : rand(0.2, 0.35),
        size: (ember ? rand(1, 3) : rand(5, 12)) * sc,
        ember,
        wob: rand(0, Math.PI * 2)
      });
    }

    function flameBaseY() {
      if (mode === 5) return H * 0.72;
      if (mode === 6) return H * 0.58;
      return H * 0.66;
    }

    function isPhone() {
      const w = window.innerWidth || W || 1920;
      const h = window.innerHeight || H || 1080;
      let coarse = false;
      try { coarse = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}
      return coarse || Math.min(w, h) <= 700;
    }

    function coverRect(viewW, viewH, imgW, imgH, zoom, focusX, focusY) {
      const scale = Math.max(viewW / imgW, viewH / imgH) * (zoom || 1);
      const w = imgW * scale;
      const h = imgH * scale;
      const fx = focusX == null ? 0.5 : focusX;
      const fy = focusY == null ? 0.5 : focusY;
      let x = viewW * 0.5 - fx * w;
      let y = viewH * 0.5 - fy * h;
      if (w >= viewW) x = clamp(x, viewW - w, 0);
      else x = (viewW - w) / 2;
      if (h >= viewH) y = clamp(y, viewH - h, 0);
      else y = (viewH - h) / 2;
      return { x: x, y: y, w: w, h: h, scale: scale };
    }

    function mapImg(nx, ny, rect) {
      return [rect.x + nx * rect.w, rect.y + ny * rect.h];
    }

    function isPortrait() { return H > W; }

    function computeBannerRect() {
      if (isPhone()) {
        const topInset = 8;
        const reserve = Math.max(96, layoutPad);
        const viewH = Math.max(140, H - reserve - topInset);
        const scale = Math.min(W / BANNER.w, viewH / BANNER.h);
        const w = BANNER.w * scale;
        const h = BANNER.h * scale;
        let x = (W - w) / 2;
        let y = topInset + Math.max(0, (viewH - h) / 2);
        if (x < 188) y = Math.max(y, 42);
        bannerRect = { x: x, y: y, w: w, h: h, scale: scale };
        window.__eamBanner = bannerRect;
        return bannerRect;
      }
      const vertical = recLayout === "vertical" || isPortrait();
      bannerRect = coverRect(
        W, H, BANNER.w, BANNER.h, 1,
        vertical ? BANNER.vertFocusX : 0.5,
        vertical ? BANNER.vertFocusY : 0.5
      );
      window.__eamBanner = bannerRect;
      return bannerRect;
    }

    function getFlamePos() {
      if (mode <= 3) {
        computeBannerRect();
        const c = mapImg(BANNER.flameX, BANNER.flameY, bannerRect);
        const b = mapImg(BANNER.flameX, BANNER.flameBaseY, bannerRect);
        return { x: c[0], y: c[1], baseX: b[0], baseY: b[1] };
      }
      const y = flameBaseY();
      return { x: W * 0.5, y: y, baseX: W * 0.5, baseY: y };
    }

    function getVoidPos() {
      computeBannerRect();
      const vertical = !isPhone() && (recLayout === "vertical" || isPortrait());
      const p = mapImg(
        vertical ? BANNER.vertVoidX : BANNER.voidX,
        vertical ? BANNER.vertVoidY : BANNER.voidY,
        bannerRect
      );
      return { x: p[0], y: p[1] };
    }

    function drawSpectrumRing(cx, cy, radius, maxLen) {
      const n = waveBands;
      const breathe = 1 + bands.sRms * 0.12 * sensitivity;
      const R = radius * breathe;
      const restOp = 0.15;
      const maxOp = 0.45;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-Math.PI / 2);
      ctx.lineCap = "round";
      const energy = clamp(bands.sEnergy * sensitivity, 0, 1);
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const v = specBands[i % n] * sensitivity;
        const len = (0.35 + v * 0.65) * maxLen * 0.45;
        const ang = (i / n) * Math.PI * 2;
        const rr = R + len;
        const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = rgba(pal.cream, restOp + (maxOp - restOp) * energy);
      ctx.lineWidth = 1.15;
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const v = clamp(specBands[i] * sensitivity, 0, 1);
        const len = 3 + v * maxLen;
        const ang = (i / n) * Math.PI * 2;
        const x0 = Math.cos(ang) * R, y0 = Math.sin(ang) * R;
        const x1 = Math.cos(ang) * (R + len), y1 = Math.sin(ang) * (R + len);
        const tt = i / (n - 1);
        const ca = hexRgb(pal.amber), cw = hexRgb(pal.wine);
        const r = Math.round(lerp(ca[0], cw[0], tt));
        const g = Math.round(lerp(ca[1], cw[1], tt));
        const b = Math.round(lerp(ca[2], cw[2], tt));
        const op = restOp + (maxOp - restOp) * v;
        ctx.strokeStyle = "rgba(" + r + "," + g + "," + b + "," + op + ")";
        ctx.lineWidth = 1 + v;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    }

    const artCache = Object.create(null);
    function rememberArt(src) {
      if (!src || artCache[src]) return;
      const img = new Image();
      img.src = src;
      artCache[src] = img;
    }
    function loadedArt(item) {
      if (!item || !item.art) return null;
      const img = artCache[item.art];
      if (img && img.complete && img.naturalWidth) return img;
      return null;
    }
    function stageImage() {
      const photo = (running || showTrackArt) ? loadedArt(currentItem()) : null;
      const img = photo || bannerImg;
      window.__eamArt = photo ? currentItem().art : "";
      return img;
    }

    function drawBannerImage() {
      const img = stageImage();
      if (!img || !img.complete || !img.naturalWidth) return;
      const r = computeBannerRect();
      ctx.drawImage(img, r.x, r.y, r.w, r.h);
    }

    function drawSoftFlameGlow() {
      const r = bannerRect;
      const bass = bands.sBass * sensitivity;
      const mid = bands.sMid * sensitivity;
      const p = mapImg(BANNER.flameX, BANNER.flameY, r);
      const fx = p[0], fy = p[1];
      const scale = r.w / 2560;
      const rad = lerp(180, 420, clamp(bass, 0, 1)) * scale;
      const flick = 1 + flameFlicker * 0.03;
      const idle = running ? 1 : 0.4;
      const a = (0.42 + bass * 0.5 + mid * 0.15) * idle;
      const sprite = flameGlowSprite();
      const size = rad * 2.04 * flick;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.drawImage(sprite, fx - size / 2, fy - size / 2, size, size * flick);
      ctx.restore();
    }

    function flameGlowSprite() {
      if (drawSoftFlameGlow._sprite) return drawSoftFlameGlow._sprite;
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const gctx = c.getContext("2d");
      const g = gctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      const core = hexRgb(pal.core), amb = hexRgb(pal.amber);
      g.addColorStop(0, "rgba(" + core[0] + "," + core[1] + "," + core[2] + ",0.72)");
      g.addColorStop(0.12, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0.4)");
      g.addColorStop(0.32, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0.16)");
      g.addColorStop(0.58, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0.05)");
      g.addColorStop(1, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0)");
      gctx.fillStyle = g;
      gctx.fillRect(0, 0, 256, 256);
      drawSoftFlameGlow._sprite = c;
      return c;
    }

    function drawLivingSmoke(time) {
      if (assetsReady < 2) return;
      const r = bannerRect;
      const mid = bands.sMid * sensitivity;
      const amp = (reducedMotion ? 1 : (2 + mid * 4)) * (r.w / 1920);
      const sh = smokeImg.naturalHeight || BANNER.h;
      const sw = smokeImg.naturalWidth || BANNER.w;
      const scroll = smokeScroll % sh;
      if (!drawLivingSmoke._c) drawLivingSmoke._c = document.createElement("canvas");
      const oc = drawLivingSmoke._c;
      const longest = Math.max(r.w, r.h, 1);
      const fit = Math.min(1, ((isPhone() ? 520 : 960) * quality) / longest);
      const ow = Math.max(2, (r.w * fit) | 0);
      const oh = Math.max(2, (r.h * fit) | 0);
      if (oc.width !== ow || oc.height !== oh) { oc.width = ow; oc.height = oh; }
      const octx = oc.getContext("2d");
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, ow, oh);
      const yScale = oh / r.h;
      const xScale = ow / r.w;
      const strip = Math.max(2, smokeStrip * yScale);
      for (let y = 0; y < oh; y += strip) {
        const cssY = y / yScale;
        const srcY0 = ((cssY + scroll) % sh + sh) % sh;
        const hDraw = Math.min(strip, oh - y);
        const cssH = hDraw / yScale;
        const dx = Math.sin((cssY + r.y) * 0.012 + time * 0.6) * amp * xScale;
        const avail = sh - srcY0;
        const need = cssH * (sh / r.h);
        if (avail >= need) {
          const srcH = Math.max(1, Math.min(need, avail));
          octx.drawImage(smokeImg, 0, srcY0, sw, srcH, dx, y, ow, hDraw);
        } else {
          const srcH1 = Math.max(1, avail);
          const h1 = srcH1 * (oh / sh);
          octx.drawImage(smokeImg, 0, srcY0, sw, srcH1, dx, y, ow, h1);
          const rest = hDraw - h1;
          if (rest > 0.5) {
            octx.drawImage(smokeImg, 0, 0, sw, Math.max(1, rest * (sh / oh)), dx, y + h1, ow, rest);
          }
        }
      }
      octx.globalCompositeOperation = "source-in";
      octx.fillStyle = "rgb(217,217,217)";
      octx.fillRect(0, 0, ow, oh);
      octx.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = "multiply";
      ctx.drawImage(oc, r.x, r.y, r.w, r.h);
      ctx.restore();
    }

    function drawFilmSweep(time, dt) {
      if (assetsReady < 3 || !FILM_PATH.length) return;
      const r = bannerRect;
      const speed = (bpm / 60) * 0.18;
      filmSweep = (filmSweep + speed * dt * (reducedMotion ? 0.3 : 1)) % 1;
      const pts = FILM_PATH;
      const idx = filmSweep * (pts.length - 1);
      const i0 = Math.floor(idx);
      const i1 = Math.min(pts.length - 1, i0 + 1);
      const tt = idx - i0;
      const nx = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * tt;
      const ny = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * tt;
      const jx = r.x + nx * r.w;
      const jy = r.y + ny * r.h;
      const band = 120 * (r.w / 2560);
      if (!drawFilmSweep._c) {
        drawFilmSweep._c = document.createElement("canvas");
      }
      const oc = drawFilmSweep._c;
      const longest = Math.max(r.w, r.h, 1);
      const fit = Math.min(1, ((isPhone() ? 640 : 1100) * quality) / longest);
      const ow = Math.max(2, (r.w * fit) | 0);
      const oh = Math.max(2, (r.h * fit) | 0);
      if (oc.width !== ow || oc.height !== oh) { oc.width = ow; oc.height = oh; }
      const octx = oc.getContext("2d");
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, ow, oh);
      const gx = (jx - r.x) * fit;
      const gy = (jy - r.y) * fit;
      const g = octx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(1, band * fit));
      const cream = hexRgb(pal.cream);
      const a = 0.25 * (filmFlicker > 0 && !reducedMotion ? 1.35 : 1);
      g.addColorStop(0, "rgba(" + cream[0] + "," + cream[1] + "," + cream[2] + "," + a + ")");
      g.addColorStop(0.55, "rgba(" + cream[0] + "," + cream[1] + "," + cream[2] + "," + (a * 0.25) + ")");
      g.addColorStop(1, "rgba(" + cream[0] + "," + cream[1] + "," + cream[2] + ",0)");
      octx.fillStyle = g;
      octx.fillRect(0, 0, ow, oh);
      octx.globalCompositeOperation = "destination-in";
      octx.drawImage(filmImg, 0, 0, ow, oh);
      octx.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(oc, r.x, r.y, r.w, r.h);
      ctx.restore();
    }

    function drawEyeGlint() {
      const p = mapImg(BANNER.eyeX, BANNER.eyeY, bannerRect);
      const x = p[0], y = p[1];
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
      const sc = bannerRect.w / 1920;
      const coreR = (6 + eyeGlow * 4) * (sc * 1920 / 2560);
      const glowR = 30 * (sc * 1920 / 2560);
      const a = 0.12 + eyeGlow * 0.7;
      if (isPhone()) {
        const sprite = eyeGlowSprite();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.drawImage(sprite, x - glowR, y - glowR, glowR * 2, glowR * 2);
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(x, y, 0, x, y, glowR);
      const core = hexRgb(pal.core), amb = hexRgb(pal.amber);
      g.addColorStop(0, "rgba(" + core[0] + "," + core[1] + "," + core[2] + "," + Math.min(0.85, a) + ")");
      g.addColorStop(coreR / glowR, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + "," + (0.35 * a) + ")");
      g.addColorStop(1, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
      ctx.restore();
    }

    function eyeGlowSprite() {
      if (drawEyeGlint._sprite) return drawEyeGlint._sprite;
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const gctx = c.getContext("2d");
      const g = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      const core = hexRgb(pal.core), amb = hexRgb(pal.amber);
      g.addColorStop(0, "rgba(" + core[0] + "," + core[1] + "," + core[2] + ",0.85)");
      g.addColorStop(0.22, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0.28)");
      g.addColorStop(1, "rgba(" + amb[0] + "," + amb[1] + "," + amb[2] + ",0)");
      gctx.fillStyle = g;
      gctx.fillRect(0, 0, 128, 128);
      drawEyeGlint._sprite = c;
      return c;
    }

    function drawWineEdgeVignette() {
      if (wineVignette <= 0) return;
      const a = Math.min(0.35, wineVignette * 0.35);
      const g = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      g.addColorStop(0, rgba(pal.wineDeep, 0));
      g.addColorStop(0.55, rgba(pal.wineDeep, a * 0.35));
      g.addColorStop(1, rgba(pal.wineDeep, a));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    function drawBreathVignette() {
      if (isPhone()) return;
      const e = bands.sEnergy * sensitivity;
      const pulseA = vignettePulse * 0.12;
      const dark = clamp(0.7 - e * 0.22 - pulseA, 0.32, 0.8);
      const key = (dark * 50 + 0.5) | 0;
      if (drawBreathVignette._key !== key || drawBreathVignette._w !== W || drawBreathVignette._h !== H) {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.16, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
        const d = key / 50;
        g.addColorStop(0, "rgba(11,10,9,0)");
        g.addColorStop(0.62, "rgba(11,10,9," + (d * 0.2) + ")");
        g.addColorStop(1, "rgba(11,10,9," + d + ")");
        drawBreathVignette._g = g;
        drawBreathVignette._key = key;
        drawBreathVignette._w = W;
        drawBreathVignette._h = H;
      }
      ctx.fillStyle = drawBreathVignette._g;
      ctx.fillRect(0, 0, W, H);
    }

    function drawGrainAndExposure() {
      if (reducedMotion) return;
      const a = 0.045;
      if (grainImg.complete && grainImg.naturalWidth) {
        if (!drawGrainAndExposure._pat) {
          drawGrainAndExposure._pat = ctx.createPattern(grainImg, "repeat");
        }
        const pat = drawGrainAndExposure._pat;
        if (pat) {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.globalCompositeOperation = "overlay";
          const gw = grainImg.naturalWidth, gh = grainImg.naturalHeight;
          const ox = 0;
          const oy = 0;
          ctx.translate(ox, oy);
          ctx.fillStyle = pat;
          ctx.fillRect(-ox, -oy, W + gw, H + gh);
          ctx.restore();
        }
      }
    }

    function drawPortada(time, dt) {
      const photo = !!(running && loadedArt(currentItem()));
      computeBannerRect();
      drawBannerImage();
      if (!photo) {
        drawSoftFlameGlow();
        drawLivingSmoke(time);
        drawFilmSweep(time, dt);
      }
      const vp = getVoidPos();
      const ringR = BANNER.ringR * bannerRect.w;
      const ringLen = ringR * 0.42;
      drawSpectrumRing(vp.x, vp.y, ringR, ringLen);
      if (!photo) {
        drawEyeGlint();
        drawParticles(dt);
        drawWineEdgeVignette();
        drawBreathVignette();
        drawGrainAndExposure();
      }
    }

    function drawParticles(dt) {
      const spawnBudget = bands.sHigh * sensitivity * 8 + bands.sBass * 2;
      if (running && Math.random() < Math.min(0.65, 0.08 + spawnBudget * 0.08)) spawnParticle(false);
      if (running && bands.sHigh * sensitivity > 0.2 && Math.random() < 0.25) spawnParticle(true);

      ctx.save();
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= p.decay * dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.wob += dt * 3;
        p.x += (p.vx + Math.sin(p.wob) * (p.ember ? 8 : 16)) * dt;
        p.y += p.vy * dt;
        p.vy -= 6 * dt;
        const a = clamp(p.life, 0, 1);
        if (p.ember) {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = "rgba(245,197,106," + (0.75 * a) + ")";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,244,200," + (0.5 * a) + ")";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (!isPhone()) {
          ctx.globalCompositeOperation = "source-over";
          const r = p.size * (1.4 - a * 0.4);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, "rgba(200,190,170," + (0.14 * a) + ")");
          g.addColorStop(1, "rgba(20,18,16,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalCompositeOperation = "source-over";
          const r = p.size * (1.4 - a * 0.4);
          ctx.globalAlpha = 0.12 * a;
          ctx.fillStyle = "rgb(200,190,170)";
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    }

  function measureChrome() {
    layoutPad = 0;
    if (!controls) return;
    const h = controls.offsetHeight || 0;
    const bottom = Math.max(12, (parseFloat(getComputedStyle(controls).bottom) || 12));
    const stack = Math.ceil(h + bottom + 14);
    document.documentElement.style.setProperty("--bar-stack", stack + "px");
    if (isPhone()) layoutPad = stack + 52;
  }

  function viewportBox() {
    const vv = window.visualViewport;
    return {
      w: Math.round((vv && vv.width) || window.innerWidth || 1920),
      h: Math.round((vv && vv.height) || window.innerHeight || 1080),
      left: (vv && vv.offsetLeft) || 0,
      top: (vv && vv.offsetTop) || 0
    };
  }

  function backingSize() {
    const view = viewportBox();
    const phone = isPhone();
    const raw = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 3);
    let bw = view.w * raw;
    let bh = view.h * raw;
    if (phone) {
      const longSide = Math.max(bw, bh);
      if (longSide > 1280) {
        const fit = 1280 / longSide;
        bw *= fit;
        bh *= fit;
      }
    } else {
      const cap = Math.min(1, 3840 / Math.max(bw, 1), 2160 / Math.max(bh, 1));
      bw *= cap;
      bh *= cap;
    }
    return {
      cssW: view.w,
      cssH: view.h,
      bw: Math.max(1, Math.floor(bw)),
      bh: Math.max(1, Math.floor(bh)),
      left: view.left,
      top: view.top
    };
  }

  let appliedW = 0, appliedH = 0, appliedBW = 0, appliedBH = 0;
  window.__eamResizes = 0;

  function resize() {
    const box = backingSize();
    canvas.style.left = box.left + "px";
    canvas.style.top = box.top + "px";
    measureChrome();
    const dw = Math.abs(box.cssW - appliedW);
    const dh = Math.abs(box.cssH - appliedH);
    const dbw = Math.abs(box.bw - appliedBW);
    const dbh = Math.abs(box.bh - appliedBH);
    if (appliedW && dw < 8 && dh < 8 && dbw < 16 && dbh < 16) return;
    canvas.style.width = box.cssW + "px";
    canvas.style.height = box.cssH + "px";
    appliedW = box.cssW;
    appliedH = box.cssH;
    appliedBW = box.bw;
    appliedBH = box.bh;
    W = box.cssW;
    H = box.cssH;
    dpr = box.bw / box.cssW;
    waveBands = isPhone() ? 48 : SPEC_BANDS;
    smokeStrip = isPhone() ? 16 : 5;
    canvas.width = box.bw;
    canvas.height = box.bh;
    drawGrainAndExposure._pat = null;
    drawBreathVignette._g = null;
    window.__eamResizes += 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let resizeTimer = 0;
  function scheduleResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  }

  function noteWork(ms) {
    workSum += ms;
    workN++;
    window.__eamWork = workSum / workN;
    workRing[workRingI] = ms;
    workRingI = (workRingI + 1) % workRing.length;
    if (workRingN < workRing.length) workRingN++;
  }

  window.__eamWorkStats = function () {
    const n = workRingN;
    if (!n) return { mean: 0, stdev: 0, n: 0 };
    let s = 0;
    let s2 = 0;
    for (let k = 0; k < n; k++) {
      const v = workRing[k];
      s += v;
      s2 += v * v;
    }
    const mean = s / n;
    const variance = Math.max(0, s2 / n - mean * mean);
    return { mean: mean, stdev: Math.sqrt(variance), n: n };
  };

  function idleDrive(time, dt) {
    const calm = reducedMotion ? 0.45 : 1;
    const breath = 0.5 + 0.5 * Math.sin(time * 0.55 * calm);
    const second = 0.5 + 0.5 * Math.sin(time * 0.22 * calm + 1.2);
    bands.sBass = envFollowDt(bands.sBass, (0.045 + breath * 0.07) * calm, 0.12, 0.12, dt);
    bands.sMid = envFollowDt(bands.sMid, (0.035 + second * 0.05) * calm, 0.12, 0.12, dt);
    bands.sHigh = envFollowDt(bands.sHigh, 0.015 * calm, 0.12, 0.12, dt);
    bands.sEnergy = envFollowDt(bands.sEnergy, (0.04 + breath * 0.06) * calm, 0.12, 0.12, dt);
    bands.sRms = envFollowDt(bands.sRms, (0.03 + breath * 0.045) * calm, 0.12, 0.12, dt);
    const flick = Math.sin(time * (reducedMotion ? 3 : 9.2)) * 0.14 * calm
      + Math.sin(time * (reducedMotion ? 4.6 : 13.4)) * 0.05 * calm;
    flameFlicker = envFollowDt(flameFlicker, flick, 0.45, 0.12, dt);
    beatFlash = Math.max(0, beatFlash - dt * 2.6);
    wineVignette = Math.max(0, wineVignette - dt / 0.6);
    vignettePulse = Math.max(0, vignettePulse - dt / 0.6);
    eyeGlow = Math.max(0, eyeGlow - dt / 0.25);
    filmFlicker = Math.max(0, filmFlicker - dt * 30);
    pulse = lerp(pulse, breath * 0.18 * calm, 1 - Math.pow(0.02, dt));
    const amp = reducedMotion ? 0.035 : (0.05 + breath * 0.07);
    for (let i = 0; i < waveBands; i++) {
      specBands[i] = amp * (0.62 + 0.38 * Math.sin(time * 0.75 + i * 0.2));
    }
  }

  function frame(now) {
    if (hiddenPause) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (!lastT) lastT = now;
    const dt = clamp((now - lastT) / 1000, 0.001, 0.05);
    lastT = now;
    const time = (now - t0) / 1000;
    const work0 = performance.now();

    if (running) analyse(dt);
    else idleDrive(time, dt);

    if (!reducedMotion) smokeScroll += 0.15 * dt * 60;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = pal.carbon;
    ctx.fillRect(0, 0, W, H);
    drawPortada(time, dt);

    drawnFrames++;
    window.__eamFrames = drawnFrames;
    window.__eamQuality = quality;
    syncLyrics();
    paintTimeline();
    noteWork(performance.now() - work0);
  }

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = isPhone() ? 1024 : 2048;
    analyser.smoothingTimeConstant = 0.8;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -20;
    freq = new Uint8Array(analyser.frequencyBinCount);
    timeDom = new Uint8Array(analyser.fftSize);
    sourceNode = audioCtx.createMediaElementSource(audioEl);
    gainNode = audioCtx.createGain();
    sourceNode.connect(analyser);
    analyser.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    applyGain();
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function sameOriginAudio(src) {
    if (!src || typeof src !== "string") return null;
    try {
      const url = new URL(src, window.location.href);
      if (url.origin !== window.location.origin) return null;
      if (url.pathname.indexOf("/visualizer/audio/") === -1) return null;
      return url.href;
    } catch (e) {
      return null;
    }
  }

  function setPlayVisible(show) {
    [prevBtn, playBtn, nextBtn, listBtn, lyricsBtn].forEach(function (btn) {
      btn.hidden = !show;
      btn.disabled = !show;
    });
    if (timelineEl) timelineEl.hidden = !show;
  }

  function readVolume() {
    try {
      var stored = localStorage.getItem("eam-visualizer-volume");
      if (stored != null && stored !== "" && !isNaN(Number(stored))) {
        volume = clamp(Number(stored), 0, 1);
        if (volume > 0) lastNonZero = volume;
      }
      muted = localStorage.getItem("eam-visualizer-muted") === "1";
    } catch (e) {}
    volumeInput.value = String(volume);
    paintMute();
  }

  function saveVolume() {
    try {
      localStorage.setItem("eam-visualizer-volume", String(volume));
      localStorage.setItem("eam-visualizer-muted", muted ? "1" : "0");
    } catch (e) {}
  }

  function applyGain() {
    if (!gainNode || !audioCtx) return;
    gainNode.gain.setValueAtTime(muted || volume === 0 ? 0 : volume, audioCtx.currentTime);
  }

  function paintMute() {
    var silent = muted || volume === 0;
    muteBtn.classList.toggle("is-muted", silent);
    muteBtn.setAttribute("aria-pressed", silent ? "true" : "false");
    muteBtn.setAttribute("aria-label", silent ? "Unmute" : "Mute");
  }

  function currentItem() {
    return playlist[trackIndex] || null;
  }

  function showNow(on) {
    var el = document.getElementById("now-playing");
    if (!el) return;
    var item = currentItem();
    if (!on || !item) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.classList.toggle("is-preview", !!item.preview);
    document.getElementById("now-album").textContent = item.album || "";
    document.getElementById("now-title").textContent = item.title || "";
    highlightCurrent();
  }

  function setPlayingUI(on) {
    playBtn.textContent = on ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", on ? "true" : "false");
    playBtn.setAttribute("aria-label", on ? "Pause" : "Play");
    showNow(on || showTrackArt);
  }

  function trackKey(item) {
    var src = item && item.src || "";
    var match = src.match(/audio\/([^/]+)\/([^/?#]+)\.mp3$/i);
    if (!match) return "";
    return match[1] + "/" + match[2];
  }

  function albumKey(item) {
    var src = item && item.src || "";
    var match = src.match(/audio\/([^/]+)\//i);
    return match ? match[1] : "";
  }

  function writeTrackUrl(item) {
    var key = trackKey(item);
    if (!key || (item && item.preview)) return;
    var next = "?track=" + encodeURIComponent(key);
    var hash = location.hash === "#previews" ? "#previews" : "";
    if (location.search === next && location.hash === hash) return;
    history.replaceState(null, "", location.pathname + next + hash);
  }

  function cue(index) {
    if (!playlist.length) return;
    trackIndex = (index % playlist.length + playlist.length) % playlist.length;
    highlightCurrent();
  }

  function prepareTrack() {
    var item = currentItem();
    if (!item) return;
    ensureAudio();
    if (assignedSrc !== item.src) {
      audioEl.src = item.src;
      assignedSrc = item.src;
    }
    loadLyrics(item);
    loadPeaks(item);
    writeTrackUrl(item);
    paintTimeline();
    if (!running) showNow(true);
  }

  function openTrack(index) {
    showTrackArt = true;
    cue(index);
    prepareTrack();
  }

  function playCurrent() {
    if (!playlist.length) return;
    ensureAudio();
    var item = currentItem();
    if (assignedSrc !== item.src) {
      audioEl.src = item.src;
      assignedSrc = item.src;
    }
    writeTrackUrl(item);
    audioEl.play().then(function () {
      running = true;
      setPlayingUI(true);
      loadLyrics(item);
    }).catch(function () {
      running = false;
      setPlayingUI(false);
    });
  }

  function step(delta) {
    if (!playlist.length) return;
    openTrack(trackIndex + delta);
    if (running) playCurrent();
  }

  function pausePlayback() {
    audioEl.pause();
    running = false;
    setPlayingUI(false);
  }

  function togglePlay() {
    if (!playlist.length) return;
    if (running) pausePlayback();
    else playCurrent();
  }

  function toggleFullscreen() {
    const root = document.documentElement;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
    } else if (root.requestFullscreen) {
      root.requestFullscreen().catch(function () {});
    }
    syncFullscreenLabel();
  }

  function syncFullscreenLabel() {
    const on = !!document.fullscreenElement;
    fsBtn.textContent = on ? "Exit" : "Fullscreen";
    fsBtn.setAttribute("aria-label", on ? "Exit fullscreen" : "Fullscreen");
    fsBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function syncCursorHide() {
    var idle = controls.classList.contains("is-idle");
    document.documentElement.classList.toggle("cursor-hidden", !!(document.fullscreenElement && idle));
  }

  var peaksCache = {};
  var peaksPending = {};
  var activePeaks = null;
  var remainMode = false;
  var pendingSeek = null;
  var dragSeek = false;
  var hoverTime = null;
  var lastWaveKey = "";

  try {
    remainMode = localStorage.getItem("eam-visualizer-remain") === "1";
  } catch (e) {}

  function formatStamp(seconds) {
    var t = Math.max(0, Math.floor(Number(seconds) || 0));
    var m = Math.floor(t / 60);
    var s = t % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function durationReady() {
    return isFinite(audioEl.duration) && audioEl.duration > 0;
  }

  function currentDuration() {
    return durationReady() ? audioEl.duration : 0;
  }

  function currentTimeSafe() {
    if (pendingSeek != null && isFinite(pendingSeek)) return pendingSeek;
    var t = audioEl.currentTime;
    return isFinite(t) ? t : 0;
  }

  function trackStamp(item) {
    var src = item && item.src || "";
    var match = String(src).match(/audio\/([^/]+)\/([^/?#]+)\.mp3/i);
    if (!match) return null;
    return { album: match[1], track: match[2] };
  }

  function loadPeaks(item) {
    activePeaks = null;
    lastWaveKey = "";
    var stamp = trackStamp(item);
    if (!stamp) {
      drawWave();
      return;
    }
    if (peaksCache[stamp.album]) {
      activePeaks = peaksCache[stamp.album][stamp.track] || null;
      drawWave();
      return;
    }
    if (peaksPending[stamp.album]) {
      peaksPending[stamp.album].push(stamp);
      drawWave();
      return;
    }
    peaksPending[stamp.album] = [stamp];
    fetch("peaks/" + encodeURIComponent(stamp.album) + ".json").then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.json();
    }).then(function (data) {
      peaksCache[stamp.album] = data && typeof data === "object" ? data : {};
    }).catch(function () {
      peaksCache[stamp.album] = {};
    }).then(function () {
      var waiting = peaksPending[stamp.album] || [];
      delete peaksPending[stamp.album];
      var current = trackStamp(currentItem());
      if (current && current.album === stamp.album) {
        activePeaks = peaksCache[stamp.album][current.track] || null;
      }
      lastWaveKey = "";
      drawWave();
    });
    drawWave();
  }

  function lyricAt(time) {
    if (!lyricLines.length) return null;
    var idx = -1;
    for (var i = 0; i < lyricLines.length; i++) {
      if (lyricLines[i].time <= time + 0.03) idx = i;
      else break;
    }
    if (idx < 0) return { time: 0, text: "" };
    return lyricLines[idx];
  }

  function drawWave() {
    if (!waveCanvas || !seekEl) return;
    var w = seekEl.clientWidth;
    var h = seekEl.clientHeight;
    if (w < 2 || h < 2) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var bw = Math.max(1, Math.round(w * dpr));
    var bh = Math.max(1, Math.round(h * dpr));
    if (waveCanvas.width !== bw || waveCanvas.height !== bh) {
      waveCanvas.width = bw;
      waveCanvas.height = bh;
    }
    var c = waveCanvas.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    var mobile = window.innerWidth < 700;
    var mid = h * 0.46;
    var maxH = mobile ? 11 : 13.5;
    var dur = currentDuration();
    var cur = currentTimeSafe();
    var prog = dur ? Math.max(0, Math.min(1, cur / dur)) : 0;
    c.fillStyle = "rgba(224,162,74,0.34)";
    c.fillRect(0, mid - 0.5, w, 1);
    var peaks = activePeaks;
    if (peaks && peaks.length) {
      var n = peaks.length;
      var step = w / n;
      var barW = Math.max(1, step * 0.52);
      for (var i = 0; i < n; i++) {
        var x = (i + 0.5) * step;
        var f = (i + 0.5) / n;
        var amp = Math.max(1.1, (Number(peaks[i]) || 0) / 100 * maxH);
        if (f <= prog) {
          var t = prog > 0 ? f / prog : 0;
          var r = Math.round(107 + (224 - 107) * t);
          var g = Math.round(26 + (162 - 26) * t);
          var b = Math.round(36 + (74 - 36) * t);
          c.fillStyle = "rgba(" + r + "," + g + "," + b + ",0.92)";
        } else {
          c.fillStyle = "rgba(232, 220, 192, 0.36)";
        }
        c.fillRect(x - barW / 2, mid - amp, barW, amp * 2);
      }
    } else {
      var gy = mid - 1.5;
      c.fillStyle = "rgba(232, 220, 192, 0.16)";
      c.fillRect(0, gy, w, 3);
      if (prog > 0) {
        var grd = c.createLinearGradient(0, 0, w * prog, 0);
        grd.addColorStop(0, "#6B1A24");
        grd.addColorStop(0.3, "#8d2a2c");
        grd.addColorStop(0.68, "#c4703a");
        grd.addColorStop(1, "#E0A24A");
        c.fillStyle = grd;
        c.fillRect(0, gy, w * prog, 3);
      }
    }
    if (dur && lyricLines.length) {
      for (var li = 0; li < lyricLines.length; li++) {
        var line = lyricLines[li];
        if (line.time <= 0.5) continue;
        var prev = lyricLines[li - 1];
        var gap = prev ? line.time - prev.time : 0;
        var section = !line.text || gap >= 12 || (prev && !prev.text);
        var tx = line.time / dur * w;
        var y0 = mid + maxH + 3;
        if (section) {
          c.fillStyle = "rgba(224,162,74,0.95)";
          c.save();
          c.translate(tx, y0 + 3);
          c.rotate(Math.PI / 4);
          c.fillRect(-2, -2, 4, 4);
          c.restore();
        } else {
          c.fillStyle = line.time <= cur ? "rgba(255, 226, 170, 0.75)" : "rgba(232,220,192,0.45)";
          c.fillRect(tx - 0.5, y0, 1, 4);
        }
      }
    }
  }

  function paintTimeline() {
    if (!timelineEl || timelineEl.hidden) return;
    var dur = currentDuration();
    var cur = currentTimeSafe();
    if (elapsedEl) elapsedEl.textContent = formatStamp(cur);
    if (totalEl) {
      if (remainMode && dur) totalEl.textContent = "-" + formatStamp(Math.max(0, dur - cur));
      else totalEl.textContent = formatStamp(dur);
      totalEl.setAttribute("aria-label", remainMode ? "Show total duration" : "Show remaining time");
    }
    var pct = dur ? Math.max(0, Math.min(100, cur / dur * 100)) : 0;
    if (playheadEl) playheadEl.style.left = pct + "%";
    if (seekEl) {
      seekEl.setAttribute("aria-valuemax", String(Math.round(dur)));
      seekEl.setAttribute("aria-valuenow", String(Math.round(cur)));
      seekEl.setAttribute("aria-valuetext", formatStamp(cur));
    }
    var key = [Math.round(cur * 4), Math.round(dur), activePeaks ? activePeaks.length : 0, lyricLines.length, seekEl ? seekEl.clientWidth : 0].join(":");
    if (key !== lastWaveKey) {
      lastWaveKey = key;
      drawWave();
    }
  }

  function applySeek(seconds) {
    var dur = currentDuration();
    if (!dur) {
      pendingSeek = seconds;
      if (!assignedSrc && currentItem()) prepareTrack();
      try { audioEl.load(); } catch (e) {}
      paintTimeline();
      return;
    }
    var t = Math.max(0, Math.min(dur, seconds));
    pendingSeek = null;
    try { audioEl.currentTime = t; } catch (e) {}
    paintTimeline();
    syncLyrics();
  }

  function seekBy(delta) {
    if (!playlist.length) return;
    if (!assignedSrc && currentItem()) prepareTrack();
    var dur = currentDuration();
    var base = currentTimeSafe();
    if (!dur) {
      pendingSeek = Math.max(0, base + delta);
      try { audioEl.load(); } catch (e) {}
      paintTimeline();
      return;
    }
    applySeek(base + delta);
  }

  function timeFromPointer(event) {
    var rect = seekEl.getBoundingClientRect();
    var x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    var dur = currentDuration();
    if (!rect.width || !dur) return 0;
    return x / rect.width * dur;
  }

  function placeTip(time) {
    if (!tipEl || !seekEl) return;
    var dur = currentDuration();
    var pct = dur ? time / dur * 100 : 0;
    hoverEl.hidden = false;
    hoverEl.style.left = pct + "%";
    tipEl.hidden = false;
    tipTimeEl.textContent = formatStamp(time);
    var item = currentItem();
    if (!item || !item.lyrics) {
      tipLineEl.textContent = "";
    } else {
      var line = lyricAt(time);
      tipLineEl.textContent = line && line.text ? line.text : "Instrumental";
    }
    tipEl.style.left = pct + "%";
    var tipBox = tipEl.getBoundingClientRect();
    var pad = 8;
    var shift = 0;
    if (tipBox.left < pad) shift = pad - tipBox.left;
    if (tipBox.right > window.innerWidth - pad) shift = window.innerWidth - pad - tipBox.right;
    if (shift) {
      var width = seekEl.getBoundingClientRect().width || 1;
      tipEl.style.left = (pct + shift / width * 100) + "%";
    }
  }

  function hideTip() {
    if (hoverEl) hoverEl.hidden = true;
    if (tipEl) tipEl.hidden = true;
    hoverTime = null;
  }

  function holdTimeline() {
    timelineHold = true;
    revealControls();
  }

  function releaseTimeline() {
    if (dragSeek) return;
    timelineHold = false;
    revealControls();
  }

  if (seekEl) {
    seekEl.addEventListener("pointerdown", function (event) {
      if (event.button != null && event.button !== 0) return;
      dragSeek = true;
      holdTimeline();
      try { seekEl.setPointerCapture(event.pointerId); } catch (e) {}
      if (!assignedSrc && currentItem()) prepareTrack();
      var t = timeFromPointer(event);
      hoverTime = t;
      applySeek(t);
      placeTip(t);
      event.preventDefault();
    });
    seekEl.addEventListener("pointermove", function (event) {
      var touch = event.pointerType === "touch" || event.pointerType === "pen";
      if (dragSeek) {
        var t = timeFromPointer(event);
        hoverTime = t;
        applySeek(t);
        placeTip(t);
        return;
      }
      if (touch) return;
      holdTimeline();
      var ht = timeFromPointer(event);
      hoverTime = ht;
      placeTip(ht);
    });
    function endDrag(event) {
      if (!dragSeek) return;
      dragSeek = false;
      if (event && event.pointerType !== "touch") placeTip(timeFromPointer(event));
      else hideTip();
      releaseTimeline();
    }
    seekEl.addEventListener("pointerup", endDrag);
    seekEl.addEventListener("pointercancel", endDrag);
    seekEl.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "touch") return;
      holdTimeline();
    });
    seekEl.addEventListener("pointerleave", function () {
      if (dragSeek) return;
      hideTip();
      releaseTimeline();
    });
    seekEl.addEventListener("focus", holdTimeline);
    seekEl.addEventListener("blur", function () {
      hideTip();
      releaseTimeline();
    });
  }
  if (totalEl) {
    totalEl.addEventListener("click", function (event) {
      event.stopPropagation();
      remainMode = !remainMode;
      try { localStorage.setItem("eam-visualizer-remain", remainMode ? "1" : "0"); } catch (e) {}
      paintTimeline();
      revealControls();
    });
  }
  if (timelineEl) {
    timelineEl.addEventListener("pointerenter", holdTimeline);
    timelineEl.addEventListener("pointerleave", function () {
      if (!dragSeek) {
        hideTip();
        releaseTimeline();
      }
    });
  }
  audioEl.addEventListener("loadedmetadata", function () {
    if (pendingSeek != null && durationReady()) {
      var t = pendingSeek;
      pendingSeek = null;
      applySeek(t);
    } else {
      paintTimeline();
    }
  });
  audioEl.addEventListener("timeupdate", paintTimeline);
  audioEl.addEventListener("durationchange", paintTimeline);

  function revealControls() {
    controls.classList.remove("is-idle");
    document.documentElement.classList.remove("cursor-hidden");
    clearTimeout(hideTimer);
    if (listOpen || timelineHold) return;
    hideTimer = setTimeout(function () {
      controls.classList.add("is-idle");
      syncCursorHide();
    }, 3200);
  }

  function localAsset(src) {
    if (!src || typeof src !== "string") return "";
    if (src.indexOf("..") !== -1 || src.indexOf("://") !== -1 || src.charAt(0) === "/") return "";
    return src;
  }

  function localLyrics(src) {
    if (!src || typeof src !== "string") return "";
    if (src.indexOf("..") !== -1 || src.indexOf("://") !== -1 || src.charAt(0) === "/") return "";
    if (src.indexOf("lyrics/") !== 0 || !/\.lrc$/i.test(src)) return "";
    return src;
  }

  var lyricsOn = true;
  var lyricLines = [];
  var lyricIndex = -2;
  var lyricToken = 0;
  var lyricKey = "";

  function readLyricsPref() {
    try {
      if (localStorage.getItem("eam-visualizer-lyrics") === "0") lyricsOn = false;
    } catch (e) {}
    paintLyricsToggle();
  }

  function saveLyricsPref() {
    try {
      localStorage.setItem("eam-visualizer-lyrics", lyricsOn ? "1" : "0");
    } catch (e) {}
  }

  function paintLyricsToggle() {
    if (!lyricsBtn) return;
    lyricsBtn.setAttribute("aria-pressed", lyricsOn ? "true" : "false");
    lyricsBtn.setAttribute("aria-label", lyricsOn ? "Hide lyrics" : "Show lyrics");
    lyricsBtn.classList.toggle("is-lyrics-off", !lyricsOn);
    lyricIndex = -2;
    syncLyrics();
  }

  function stampSeconds(min, sec, frac) {
    var extra = 0;
    if (frac) {
      if (frac.length === 1) extra = Number(frac) / 10;
      else if (frac.length === 2) extra = Number(frac) / 100;
      else extra = Number(frac.slice(0, 3)) / 1000;
    }
    return Number(min) * 60 + Number(sec) + extra;
  }

  function parseLrc(text) {
    var lines = [];
    var rows = String(text || "").split(/\r?\n/);
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (/^\[(ti|ar|al|length|by|offset|re|ve):/i.test(row.trim())) continue;
      var tags = row.match(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g);
      if (!tags) continue;
      var words = row.replace(/\[[^\]]*\]/g, "").trim();
      for (var t = 0; t < tags.length; t++) {
        var m = tags[t].match(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/);
        if (!m) continue;
        lines.push({ time: stampSeconds(m[1], m[2], m[3]), text: words });
      }
    }
    lines.sort(function (a, b) { return a.time - b.time; });
    return lines;
  }

  function lyricParts(text) {
    var parts = [];
    var re = /\(([^)]*)\)/g;
    var last = 0;
    var match;
    while ((match = re.exec(text))) {
      if (match.index > last) parts.push({ text: text.slice(last, match.index), back: false });
      parts.push({ text: match[0], back: true });
      last = match.index + match[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), back: false });
    if (!parts.length && text) parts.push({ text: text, back: false });
    return parts;
  }

  function lineText(idx) {
    if (idx < 0 || idx >= lyricLines.length) return "";
    return lyricLines[idx].text || "";
  }

  function fillLine(node, text, current) {
    if (!node) return;
    if (node.getAttribute("data-line") === text && node.classList.contains("is-current") === !!current) return;
    node.setAttribute("data-line", text);
    node.textContent = "";
    node.classList.toggle("is-current", !!current);
    if (!text) return;
    lyricParts(text).forEach(function (part) {
      if (!part.text) return;
      if (part.back) {
        var em = document.createElement("em");
        em.textContent = part.text;
        node.appendChild(em);
      } else {
        node.appendChild(document.createTextNode(part.text));
      }
    });
    if (current) {
      node.classList.remove("is-rise");
      void node.offsetWidth;
      node.classList.add("is-rise");
    }
  }

  function paintLyrics(idx) {
    if (!lyricsBox) return;
    var text = lyricsOn ? lineText(idx) : "";
    var ahead = lyricsOn && idx < 0 ? lineText(0) : lineText(idx + 1);
    if (!text && !ahead) {
      if (!lyricsBox.hidden) lyricsBox.hidden = true;
      return;
    }
    var lines = lyricsBox.querySelectorAll(".lyric-line");
    fillLine(lines[0], lineText(idx - 1), false);
    fillLine(lines[1], text, true);
    fillLine(lines[2], ahead, false);
    lyricsBox.hidden = false;
  }

  function syncLyrics() {
    if (!lyricsOn || !lyricLines.length) {
      paintLyrics(-1);
      return;
    }
    var t = audioEl.currentTime || 0;
    var idx = -1;
    for (var i = 0; i < lyricLines.length; i++) {
      if (lyricLines[i].time <= t + 0.03) idx = i;
      else break;
    }
    if (idx === lyricIndex) return;
    lyricIndex = idx;
    paintLyrics(idx);
  }

  function loadLyrics(item) {
    var path = item && item.lyrics;
    if (lyricKey === (path || "") && (path ? lyricLines.length : true)) {
      syncLyrics();
      return;
    }
    var token = ++lyricToken;
    lyricKey = path || "";
    lyricLines = [];
    lyricIndex = -2;
    paintLyrics(-1);
    if (!path) return;
    fetch(path).then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.text();
    }).then(function (text) {
      if (token !== lyricToken) return;
      lyricLines = parseLrc(text);
      lyricIndex = -2;
      syncLyrics();
      lastWaveKey = "";
      drawWave();
    }).catch(function () {
      if (token !== lyricToken) return;
      lyricLines = [];
      paintLyrics(-1);
      lastWaveKey = "";
      drawWave();
    });
  }

  function appendGroup(title, rows, preview) {
    var group = document.createElement("section");
    group.className = "track-group";
    var heading = document.createElement("h3");
    var cover = preview && rows[0] && rows[0].item.cover;
    if (cover) {
      var head = document.createElement("div");
      head.className = "track-head";
      var img = document.createElement("img");
      img.src = cover;
      img.alt = "";
      img.width = 72;
      img.height = 72;
      head.appendChild(img);
      heading.textContent = title;
      head.appendChild(heading);
      group.appendChild(head);
    } else {
      heading.textContent = title;
      group.appendChild(heading);
    }
    rows.forEach(function (row) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track";
      btn.dataset.index = String(row.index);
      var name = document.createElement("span");
      name.textContent = row.item.title;
      btn.appendChild(name);
      if (preview) {
        btn.dataset.preview = "1";
        var kind = document.createElement("span");
        kind.className = "track-kind";
        kind.textContent = "Preview";
        btn.appendChild(kind);
      }
      btn.addEventListener("click", function () {
        openTrack(row.index);
        playCurrent();
      });
      group.appendChild(btn);
    });
    trackBody.appendChild(group);
  }

  function renderTracklist() {
    if (!trackBody) return;
    trackBody.replaceChildren();
    var groups = [];
    var previews = [];
    playlist.forEach(function (item, index) {
      if (item.preview) {
        previews.push({ item: item, index: index });
        return;
      }
      var found = null;
      for (var i = 0; i < groups.length; i++) {
        if (groups[i].album === item.album) found = groups[i];
      }
      if (!found) {
        found = { album: item.album || "Tracks", items: [] };
        groups.push(found);
      }
      found.items.push({ item: item, index: index });
    });
    var shelf = groups.map(function (group) {
      return { album: group.album, items: group.items, preview: false };
    });
    if (previews.length) {
      shelf.push({
        album: previews[0].item.album || "Previews",
        items: previews,
        preview: true
      });
    }
    shelf.sort(function (a, b) {
      var da = (a.items[0] && a.items[0].item.released) || "";
      var db = (b.items[0] && b.items[0].item.released) || "";
      if (da && db && da !== db) return da < db ? 1 : -1;
      if (da && !db) return -1;
      if (!da && db) return 1;
      return 0;
    });
    shelf.forEach(function (group) {
      appendGroup(group.album, group.items, group.preview);
    });
    highlightCurrent();
  }

  function highlightCurrent() {
    document.querySelectorAll("#tracklist .track").forEach(function (btn) {
      var on = Number(btn.dataset.index) === trackIndex;
      btn.classList.toggle("is-current", on);
      if (on) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
  }

  function setListOpen(open) {
    listOpen = open;
    trackPanel.hidden = !open;
    listBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      revealControls();
      var current = trackPanel.querySelector(".track.is-current") || trackPanel.querySelector(".track");
      if (current) current.focus();
    } else {
      revealControls();
    }
  }

  function nudge(event) {
    event.stopPropagation();
    revealControls();
  }
  prevBtn.addEventListener("click", function (event) { nudge(event); step(-1); });
  playBtn.addEventListener("click", function (event) { nudge(event); togglePlay(); });
  nextBtn.addEventListener("click", function (event) { nudge(event); step(1); });
  muteBtn.addEventListener("click", function (event) {
    nudge(event);
    muted = !muted;
    if (!muted && volume === 0) {
      volume = lastNonZero || 0.6;
      volumeInput.value = String(volume);
    }
    saveVolume();
    applyGain();
    paintMute();
  });
  volumeInput.addEventListener("input", function () {
    volume = clamp(Number(volumeInput.value), 0, 1);
    if (volume > 0) lastNonZero = volume;
    muted = volume === 0;
    saveVolume();
    applyGain();
    paintMute();
    revealControls();
  });
  fsBtn.addEventListener("click", function (event) {
    nudge(event);
    toggleFullscreen();
  });
  listBtn.addEventListener("click", function (event) {
    nudge(event);
    setListOpen(!listOpen);
  });
  lyricsBtn.addEventListener("click", function (event) {
    nudge(event);
    lyricsOn = !lyricsOn;
    saveLyricsPref();
    paintLyricsToggle();
  });
  trackPanel.addEventListener("click", function (event) {
    if (event.target === trackPanel) setListOpen(false);
  });
  document.addEventListener("keydown", function (event) {
    var tag = event.target && event.target.tagName;
    if (tag === "TEXTAREA") return;
    if (tag === "INPUT" && event.target.type !== "range") return;
    if (event.key === "Escape" && listOpen) {
      event.preventDefault();
      setListOpen(false);
      return;
    }
    if ((event.key === "l" || event.key === "L") && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      setListOpen(!listOpen);
      return;
    }
    var inList = event.target && event.target.closest && event.target.closest("#tracklist");
    if (inList && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      var tracks = Array.prototype.slice.call(document.querySelectorAll("#tracklist .track"));
      var index = tracks.indexOf(event.target);
      var next = tracks[index + (event.key === "ArrowDown" ? 1 : -1)];
      if (next) next.focus();
      return;
    }
    if (event.key === " " || event.code === "Space") {
      if (event.target && event.target.classList && event.target.classList.contains("track")) return;
      event.preventDefault();
      togglePlay();
    } else if (event.shiftKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      seekBy(event.key === "ArrowRight" ? 5 : -5);
      revealControls();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (event.target === volumeInput) return;
      event.preventDefault();
      volume = clamp(volume + (event.key === "ArrowUp" ? 0.05 : -0.05), 0, 1);
      if (volume > 0) lastNonZero = volume;
      muted = volume === 0;
      volumeInput.value = String(volume);
      saveVolume();
      applyGain();
      paintMute();
    }
  });
  document.addEventListener("fullscreenchange", function () {
    syncFullscreenLabel();
    syncCursorHide();
  });
  window.addEventListener("pointermove", revealControls);
  window.addEventListener("pointerdown", revealControls);
  audioEl.addEventListener("seeked", syncLyrics);
  audioEl.addEventListener("ended", function () {
    if (!playlist.length) return;
    openTrack(trackIndex + 1);
    playCurrent();
  });

  document.addEventListener("visibilitychange", function () {
    hiddenPause = document.hidden;
    if (hiddenPause) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastT = 0;
    } else if (!raf) {
      lastT = 0;
      raf = requestAnimationFrame(frame);
    }
  });

  window.addEventListener("resize", scheduleResize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleResize);
  }
  if (window.ResizeObserver && controls) {
    const barObserver = new ResizeObserver(function () {
      measureChrome();
      drawWave();
    });
    barObserver.observe(controls);
  }
  if (window.ResizeObserver && seekEl) {
    const waveObserver = new ResizeObserver(function () { drawWave(); });
    waveObserver.observe(seekEl);
  }
  resize();
  readVolume();
  readLyricsPref();
  revealControls();
  setPlayVisible(false);
  raf = requestAnimationFrame(frame);

  fetch("playlist.json")
    .then(function (response) { return response.ok ? response.json() : []; })
    .catch(function () { return []; })
    .then(function (data) {
      playlist.length = 0;
      function pushItems(list, preview) {
        if (!Array.isArray(list)) return;
        for (let i = 0; i < list.length; i++) {
          const item = list[i] || {};
          const href = sameOriginAudio(item.src);
          if (!href) continue;
          playlist.push({
            album: item.album || "",
            title: item.title || "Track",
            src: href,
            preview: !!preview,
            art: localAsset(item.art),
            cover: localAsset(item.cover),
            lyrics: localLyrics(item.lyrics),
            released: (/^\d{4}-\d{2}-\d{2}$/.test(item.released || "")) ? item.released : ""
          });
          if (item.art) rememberArt(localAsset(item.art));
          if (item.cover) rememberArt(localAsset(item.cover));
        }
      }
      if (Array.isArray(data)) pushItems(data, false);
      else if (data && typeof data === "object") {
        pushItems(data.tracks, false);
        pushItems(data.previews, true);
        playlist.sort(function (a, b) {
          var da = a.released || "";
          var db = b.released || "";
          if (da && db && da !== db) return da < db ? 1 : -1;
          if (da && !db) return -1;
          if (!da && db) return 1;
          return 0;
        });
      }
      if (!playlist.length) {
        setPlayVisible(false);
        return;
      }
      setPlayVisible(true);
      var picked = trackFromQuery();
      if (picked >= 0) showTrackArt = true;
      setPlayingUI(false);
      cue(picked >= 0 ? picked : 0);
      prepareTrack();
      try { audioEl.load(); } catch (e) {}
      renderTracklist();
      if (location.hash === "#previews") setListOpen(true);
    });

  function trackFromQuery() {
    var params = new URLSearchParams(location.search);
    var track = params.get("track") || "";
    var album = params.get("album") || "";
    var i;
    if (track) {
      for (i = 0; i < playlist.length; i++) {
        if (!playlist[i].preview && trackKey(playlist[i]) === track) return i;
      }
    }
    if (album) {
      for (i = 0; i < playlist.length; i++) {
        if (!playlist[i].preview && albumKey(playlist[i]) === album) return i;
      }
    }
    if (track || album) return 0;
    return -1;
  }
})();
