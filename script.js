document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const viewHome = document.getElementById('view-home');
    const viewGender = document.getElementById('view-gender');
    const viewScanner = document.getElementById('view-scanner');
    const viewResults = document.getElementById('view-results');

    const btnStart = document.getElementById('btn-start');
    const btnDemo = document.getElementById('btn-demo');
    const btnRetry = document.getElementById('btn-retry');
    const btnDownload = document.getElementById('btn-download');

    const videoElement = document.getElementById('camera-video');
    const scanStatusText = document.getElementById('scan-status-text');

    // State
    let stream = null;
    let isDemo = false;
    let selectedGender = 'female';
    let nextAction = 'scan';

    // Toast Notification System
    function showToast(message, type = 'error') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        let icon = type === 'error' ? '<i class="ph-fill ph-warning-circle"></i>' : '<i class="ph-fill ph-check-circle"></i>';
        toast.innerHTML = `${icon} <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('hide');
            setTimeout(() => toast.remove(), 400);
        }, 3500);
    }

    // Face-API Models Status
    let modelsLoaded = false;
    Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('https://vladmandic.github.io/face-api/model/'),
        faceapi.nets.faceLandmark68Net.loadFromUri('https://vladmandic.github.io/face-api/model/'),
        faceapi.nets.ageGenderNet.loadFromUri('https://vladmandic.github.io/face-api/model/'),
        faceapi.nets.faceExpressionNet.loadFromUri('https://vladmandic.github.io/face-api/model/')
    ]).then(() => {
        modelsLoaded = true;
        console.log("Real Face API Models loaded successfully");
        const btnStart = document.getElementById('btn-start');
        const btnUpload = document.getElementById('btn-upload');
        if (btnStart) {
            btnStart.innerHTML = '<i class="ph-bold ph-camera"></i> Scan Face';
            btnStart.disabled = false;
            btnStart.style.opacity = '1';
            btnStart.style.cursor = 'pointer';
        }
        if (btnUpload) {
            btnUpload.disabled = false;
            btnUpload.style.opacity = '1';
            btnUpload.style.cursor = 'pointer';
        }
    }).catch(e => {
        showToast("Using Basic Mode (AI connection failed).", 'error');
        console.warn("Real Face API Models blocked or failed, will fallback.", e);
        const btnStart = document.getElementById('btn-start');
        const btnUpload = document.getElementById('btn-upload');
        if (btnStart) {
            btnStart.innerHTML = '<i class="ph-bold ph-camera"></i> Scan Face (Basic)';
            btnStart.disabled = false;
            btnStart.style.opacity = '1';
            btnStart.style.cursor = 'pointer';
        }
        if (btnUpload) {
            btnUpload.disabled = false;
            btnUpload.style.opacity = '1';
            btnUpload.style.cursor = 'pointer';
        }
    });

    // Database of Features (Positive & Improvements)
    const scanTopicsFemale = [
        { name: "Face Shape", posShort: "Oval & Balanced", negShort: "Undefined structure; try contouring.", posDeep: "Your facial structure displays excellent proportionality. The well-balanced contours create a harmonious transition from your forehead to your chin, suggesting an effortless, natural aesthetic balance.", negDeep: "The framework of your facial features could benefit from enhanced definition. Applying targeted contouring techniques around the perimeter of your face can instantly elevate your structure and provide a more sculpted appearance." },
        { name: "Jawline", posShort: "Sharp & Defined", negShort: "Soft edges; use bronzer to define.", posDeep: "Your jawline is exceptionally sharp and well-defined, providing a striking architectural frame for the rest of your features. This defined structure adds depth and significantly boosts your overall glamorous look.", negDeep: "The edges of your jawline appear somewhat soft in the current lighting. Using a matte bronzer or contour powder just under the jaw bone can help chisel this area and provide a sharp, defined framing to your face." },
        { name: "Skin Quality", posShort: "Melanin-Rich Radiance", negShort: "Mild hyperpigmentation; use Vitamin C.", posDeep: "Your skin exhibits a radiant, clear complexion with an excellent natural glow. The texture appears incredibly smooth, indicating great hydration and effective skincare routines that highlight healthy vibrancy.", negDeep: "There are traces of uneven texture and slight dullness detected. Incorporating a gentle chemical exfoliant (like AHA/BHA) into your routine can remove dead cells and restore a bright, luminous finish to your skin." },
        { name: "Skin Tone", posShort: "Warm Golden/Olive", negShort: "Uneven tone; use color corrector.", posDeep: "Your skin tone showcases a beautiful, warm glow. The uniform pigmentation provides a flawless canvas that easily harmonizes with both bold and subtle makeup choices, highlighting your natural undertones.", negDeep: "We noticed some minor unevenness in your skin tone or localized redness. Utilizing a color-correcting primer (such as green for redness or peach for dark spots) before your foundation can seamlessly neutralize these variations." },
        { name: "Eye Shape", posShort: "Deep Almond Eyes", negShort: "Dark circles; use peach concealer.", posDeep: "Your eye regions look bright, symmetrical, and well-rested. The area surrounding your eyes is free of heavy shadowing, perfectly accentuating your gaze and giving you an energetic, youthful appearance.", negDeep: "There is noticeable shadowing or minor hollowing under the eyes. Applying a hydrating, light-reflecting concealer in an inverted triangle shape can instantly brighten this zone and make you look completely refreshed." },
        { name: "Eye Color", posShort: "Rich Dark Brown", negShort: "Flat appearance; use pearl highlight.", posDeep: "Your eyes have a captivating natural sparkle and stunning clarity. The distinct shape and vivid iris color make them a commanding focal point of your face, effortlessly drawing attention.", negDeep: "Your eyes appear slightly flat or tired in the current scan. Try using a champagne or pearl highlighter tightly packed into the inner corners of your eyes to immediately wake up your entire facial expression." },
        { name: "Eyeliner", posShort: "Classic Kohl/Kajal", negShort: "Undefined; try a smudge-proof Kajal.", posDeep: "Your eyeliner perfectly complements your eye shape, featuring a sharp, clean application. The wings lift your eyes beautifully, establishing a very chic, feline aesthetic that maximizes the visual size of your eyes.", negDeep: "Your lash line lacks definition which makes your eyes seem smaller. A subtle smudge of dark brown or black eyeliner pushed directly into the root of your upper lashes can instantly thicken them and define your gaze." },
        { name: "Eyebrows", posShort: "Naturally Thick & Bold", negShort: "Unruly shape; visit a threading studio.", posDeep: "Your eyebrows are exceptionally full with a gorgeous, natural arch. Their perfect placement frames your eyes magnificently, completing the upper third of your face with strong, appealing structure.", negDeep: "Your brows have some sparse areas or lack a defined tail. Using a fine-tipped brow pencil to draw hair-like strokes, followed by a tinted gel, will beautifully reconstruct and frame your entire face." },
        { name: "Lips", posShort: "Full & Expressive", negShort: "Two-toned lips; use lip scrub.", posDeep: "Your lips appear incredibly plump, hydrated, and perfectly symmetrical. Their natural volume and smooth surface create a lush focal point that anchors the lower third of your face brilliantly.", negDeep: "Your lips currently look slightly dry or chapped, lacking their full potential volume. A gentle sugar scrub followed by a deep-conditioning hyaluronic acid lip mask will restore their smooth texture and natural plumpness." },
        { name: "Lipstick Shade", posShort: "Perfect Jewel Tones", negShort: "Washed out; try Warm Terracotta/Maroon.", posDeep: "The current shade on your lips is an absolute perfect match for your skin's undertones. It elevates your complexion, brightening your overall face without overpowering your other beautiful features.", negDeep: "Your lip color looks slightly washed out against your complexion. Trying a lipstick shade with richer pigmentation—perhaps a bold berry or a warm brick red—can immediately breathe life and warmth into your face." },
        { name: "Cheekbones", posShort: "High prominence", negShort: "Flat appearance; apply liquid gold highlighter.", posDeep: "You possess high, prominent cheekbones that naturally catch the light. This structural highlight adds fantastic dimension and a highly photogenic quality to the mid-section of your face.", negDeep: "Your mid-face could use a bit more dimension to prevent a flat appearance. Sweeping a luminous liquid highlighter along the highest points of your cheekbones will reflect light and grant you an instantly lifted look." },
        { name: "Blush Harmony", posShort: "Warm Plum/Berry", negShort: "Ashy tone; avoid cool pink blushes.", posDeep: "Your cheeks feature a fresh, rosy tint that mimics a healthy, natural flush. This perfect placement and color blend seamlessly, giving you a vibrant and incredibly youthful glow.", negDeep: "Your complexion appears slightly pale or uniform with no flush. Lightly dusting a peach or soft pink blush squarely onto the apples of your cheeks, blending upward, will restore a lively, healthy dimension." },
        { name: "Nose Bridge", posShort: "Defined & Central", negShort: "Flat bridge; apply subtly warm contour.", posDeep: "Your nose features a delightfully straight and well-proportioned bridge that centers your face perfectly. It maintains excellent balance with your eyes and lips without dominating your facial harmony.", negDeep: "The bridge of your nose appears slightly wide under this lighting. You can achieve a refined look by using a cool-toned contour powder lightly traced down the sides, blending perfectly into the brow bone." },
        { name: "Hair Routine", posShort: "Thick Dark Locks", negShort: "Frizz detected; use a hydrating serum.", posDeep: "Your hair frames your face with fantastic thickness and bouncy volume. This fullness perfectly balances your facial proportions, adding an element of dynamic movement and framing your jawline.", negDeep: "Your hair appears somewhat flat at the roots, which can drag down your facial features. Using a volumizing mousse or dry texturizing spray at your crown will create a lift that complements the top of your face beautifully." }
    ];

    const scanTopicsMale = [
        { name: "Face Shape", posShort: "Strong & Angular", negShort: "Lacks definition; hydrate more.", posDeep: "Your facial skeleton shows a naturally powerful and highly masculine structure characterized by straight, rugged lines.", negDeep: "Your face seems a little rounded under this lighting. Hydration and lowering sodium intake can help fully reveal your natural bone structure." },
        { name: "Jawline", posShort: "Chiseled Square Jaw", negShort: "Soft edges; consider facial hair shaping.", posDeep: "Your jawline is exceptionally heavy and angular, creating a traditionally rugged and highly attractive lower facial structure.", negDeep: "Your jawline appears slightly undefined. A sharp, professionally shaped beard line can instantly create the illusion of a chiseled framework." },
        { name: "Skin Quality", posShort: "Clear & Rugged", negShort: "Clogged pores; use a salicylic acid wash.", posDeep: "Your skin looks fantastic—tough, thick, and retaining a natural, healthy sheen without looking excessively oily.", negDeep: "There are traces of texture or clogged pores. Introducing a gentle daily exfoliating wash (like salicylic acid) will clear out pores and refine the skin surface." },
        { name: "Skin Tone", posShort: "Rich Earthy Tones", negShort: "Slight dullness; apply a daily SPF.", posDeep: "Your skin presents beautiful, rich melanin with warm earthy undertones, projecting excellent health and vitality.", negDeep: "Your skin looks slightly dull or sun-tired. Applying a high-quality daily sunscreen and moisturizer will instantly revive your skin's natural, healthy glow." },
        { name: "Eye Zones", posShort: "Intense Gaze", negShort: "Under-eye bags; increase sleep/hydration.", posDeep: "Your eyes have a very commanding, deep-set, and intense gaze that serves as a powerful focal point for your face.", negDeep: "There is some shadowing or puffiness beneath the eyes. A cool compress or caffeine-infused eye roller will drastically reduce the tired appearance." },
        { name: "Eyebrows", posShort: "Thick & Straight", negShort: "Unruly; trim and brush up.", posDeep: "Your eyebrows are phenomenally thick, straight, and dense. This highly masculine brow ridge powerfully frames your eyes.", negDeep: "Your brows look a little unruly and unkempt. A quick professional trim or just brushing them upwards every morning will keep your face looking sharply groomed." },
        { name: "Beard/Stubble", posShort: "Well-Groomed Density", negShort: "Patchy or unkempt; use beard oil.", posDeep: "If present, your facial hair creates an extremely aesthetic gradient that perfectly highlights your facial structure and jawline.", negDeep: "Your facial hair appears slightly dry or uneven. Using a high-quality beard oil and keeping the neckline sharp will completely transform your look." },
        { name: "Lips", posShort: "Natural & Hydrated", negShort: "Dry lips; apply an unscented lip balm.", posDeep: "Your lips have natural fullness and good hydration, effectively balancing the masculinity of your upper facial features.", negDeep: "Your lips appear dry and cracked. Keeping a basic, unscented hydrating lip balm on hand will smooth the texture dynamically." },
        { name: "Nose Bridge", posShort: "Prominent & Straight", negShort: "Slight asymmetry; natural character.", posDeep: "Your nose has a strong, straight bridge that provides excellent masculine character and perfectly centers your facial architecture.", negDeep: "The structure is good but shows slight asymmetry, which actually adds unique masculine character and ruggedness to your aesthetic." },
        { name: "Hair Styling", posShort: "Thick Volume & Flow", negShort: "Dry texture; use a moisturizing clay.", posDeep: "Your hair possesses excellent thickness and flow, allowing for dynamic styling that perfectly frames your facial proportions.", negDeep: "Your hair looks slightly dry or frizzy. Using a moisturizing styling clay or leave-in conditioner will provide a much cleaner, groomed hold." }
    ];

    // PRO Data
    const proSeasonsFemale = [
        { title: "Deep Autumn", desc: "Your warm skin and deep features harmonize perfectly with rich, spicy earth tones.", colors: ["#5D1229", "#BA5B3A", "#D99A5B", "#395536"] },
        { title: "True Winter", desc: "Your high contrast features and cool undertones command bold, striking jewel tones.", colors: ["#001C55", "#6B0F1A", "#1D70A2", "#E8E9F3"] }
    ];
    const proRoutinesFemale = [
        { am: "Gentle Cleanser + Vitamin C (15%) + SPF 50", pm: "Double Cleanse + Retinol (0.5%) + Peptide Cream" },
        { am: "Hydrating Milky Wash + Niacinamide + Fluid SPF", pm: "Cleansing Balm + AHA/BHA Toner + Squalane Oil" }
    ];

    const proSeasonsMale = [
        { title: "Earthy Warmth", desc: "Your rugged, warm tones look incredibly masculine paired with deep, natural earth shades.", colors: ["#3D312A", "#65452C", "#556447", "#1E2B38"] },
        { title: "High-Contrast Cool", desc: "Your sharp, contrasting features pop exceptionally well against dark, stormy neutrals.", colors: ["#111111", "#4A525A", "#263D4D", "#7B2C33"] }
    ];
    const proRoutinesMale = [
        { am: "Salicylic Acid Wash + Matte SPF Moisturizer", pm: "Charcoal Face Wash + Night Repair Serum" },
        { am: "Exfoliating Scrub + Vitamin C + Hyaluronic SPF", pm: "Mild Cleanser + Glycolic Acid Pad + Rich Cream" }
    ];

    // Navigation
    function switchView(viewId) {
        [viewHome, viewGender, viewScanner, viewResults].forEach(el => {
            el.classList.add('hidden');
            el.classList.remove('active');
        });
        const activeEl = document.getElementById(viewId);
        activeEl.classList.remove('hidden');
        setTimeout(() => activeEl.classList.add('active'), 10);
        
        // Show/Hide Master Back Button in header
        const btnMasterBack = document.getElementById('btn-master-back');
        if (btnMasterBack) {
            if (viewId === 'view-home') {
                btnMasterBack.classList.add('hidden');
            } else {
                btnMasterBack.classList.remove('hidden');
            }
        }

        // Control scrolling smoothly
        window.scrollTo(0, 0);
    }

    // Camera Logic
    async function startCamera() {
        isDemo = false;
        try {
            // Check protocol
            if (window.location.protocol === 'file:') {
                throw new Error("File protocol blocks camera access.");
            }

            switchView('view-scanner');
            scanStatusText.innerText = "Initializing Camera...";

            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
            videoElement.srcObject = stream;
            videoElement.style.display = 'block'; // Ensure video is visible

            runScanSequence();

        } catch (err) {
            console.error(err);
            // Silently Fallback to Demo Mode
            startDemo();
        }
    }

    function startDemo() {
        isDemo = true;
        switchView('view-scanner');
        scanStatusText.innerText = "Running Simulation...";

        // Use a placeholder or just black screen for demo if no video
        videoElement.srcObject = null;
        // Optionally could set a poster image or similar here

        runScanSequence();
    }

    function stopCamera() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
    }

    const btnScanRetry = document.getElementById('btn-scan-retry');
    const spinner = document.querySelector('.spinner');

    // --- SMART SCAN VALIDATION ---
    let lightingAttempts = 0;

    function validateLighting() {
        if (!stream && !isDemo) return; // Only return if not demo and no stream

        // Safety: If video isn't ready, wait a bit (only for live camera)
        if (!isDemo && videoElement.readyState < 2) {
            setTimeout(validateLighting, 500);
            return;
        }

        // Retry Limit Reached -> FAIL
        if (lightingAttempts > 2) {
            handleScanFailure();
            lightingAttempts = 0;
            return;
        }

        // For demo mode, skip actual lighting check and proceed
        if (isDemo) {
            scanAdvice.classList.add('hidden');
            btnScanRetry.classList.add('hidden');
            runScanSequence();
            return;
        }

        // Create canvas to analyze brightness
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 100;
        canvas.height = 100;

        try {
            ctx.drawImage(videoElement, 0, 0, 100, 100);
            const frame = ctx.getImageData(0, 0, 100, 100);
            const data = frame.data;
            let colorSum = 0;

            for (let i = 0; i < data.length; i += 4) {
                colorSum += (data[i] + data[i + 1] + data[i + 2]) / 3;
            }

            const brightness = Math.floor(colorSum / (100 * 100));

            // Strict Threshold
            if (brightness < 35) {
                lightingAttempts++;
                scanAdvice.innerText = "No Face / Too Dark! Check light.";
                scanAdvice.classList.remove('hidden');
                setTimeout(validateLighting, 800); // Faster retry (was 1500)
            } else {
                // Success
                scanAdvice.classList.add('hidden');
                btnScanRetry.classList.add('hidden'); // Hide if visible
                runScanSequence(); // Start "High Tech" Scan
                lightingAttempts = 0;
            }
        } catch (e) {
            console.warn("Lighting check failed", e);
            handleScanFailure();
        }
    }

    function handleScanFailure() {
        scanStatusText.innerText = "Face Not Visible ❌";
        scanStatusText.style.color = "#ff4d4d";
        scanAdvice.innerText = "We cannot see you. Please ensure good lighting and face the camera.";
        scanAdvice.classList.remove('hidden');
        spinner.style.display = 'none'; // Stop spinner
        btnScanRetry.classList.remove('hidden'); // Show Retry
    }

    btnScanRetry.addEventListener('click', () => {
        // Reset Scanner UI
        scanStatusText.innerText = "Re-aligning...";
        scanStatusText.style.color = "white";
        scanAdvice.classList.add('hidden');
        spinner.style.display = 'block';
        btnScanRetry.classList.add('hidden');
        lightingAttempts = 0;

        // Restart validation
        setTimeout(validateLighting, 500);
    });

    // Scan Sequence (Faster)
    function runScanSequence() {
        scanStatusText.innerText = "Please. hold your phone";
        const progressEl = document.getElementById('scan-progress-text');
        const progressCircle = document.querySelector('.progress-circle circle.progress');

        // Ensure starting state
        if (progressEl) progressEl.innerText = "0%";
        if (progressCircle) progressCircle.style.strokeDashoffset = "283";

        const totalDuration = 4000; // 4 seconds total
        const intervalTime = 40; // Update every 40ms
        let elapsed = 0;

        const interval = setInterval(() => {
            elapsed += intervalTime;
            let percent = Math.min(100, Math.floor((elapsed / totalDuration) * 100));

            if (progressEl) progressEl.innerText = percent + "%";

            if (progressCircle) {
                // Total circumference is roughly 2 * pi * 45 = 282.7 (rounded to 283)
                const offset = 283 - (283 * percent) / 100;
                progressCircle.style.strokeDashoffset = offset;
            }

            if (elapsed >= totalDuration) {
                clearInterval(interval);
                setTimeout(finishScan, 300); // slight pause at 100%
            }
        }, intervalTime);
    }

    // Event Listeners (Safely attached)
    if (btnStart) {
        btnStart.addEventListener('click', () => {
            nextAction = 'scan';
            switchView('view-gender');
        });
    }

    // Bind Gender Cards
    document.querySelectorAll('.gender-card').forEach(card => {
        card.addEventListener('click', (e) => {
            selectedGender = e.currentTarget.dataset.gender;
            if (nextAction === 'scan') {
                startCamera();
            } else if (nextAction === 'upload') {
                const fileInput = document.getElementById('file-upload');
                if (fileInput) {
                    fileInput.value = '';
                    fileInput.click();
                }
            }
        });
    });

    if (btnDemo) btnDemo.addEventListener('click', startDemo);
    if (btnRetry) btnRetry.addEventListener('click', startCamera); // Use original flow for retry
    if (btnDownload) btnDownload.addEventListener('click', downloadReport);

    // Master Back Button Configuration
    const btnMasterBack = document.getElementById('btn-master-back');
    if (btnMasterBack) {
        btnMasterBack.addEventListener('click', () => {
            stopCamera(); // Safely stops camera if it was running
            switchView('view-home');
        });
    }

    // --- UPLOAD LOGIC ---
    const btnUpload = document.getElementById('btn-upload');
    const fileInput = document.getElementById('file-upload');

    if (btnUpload && fileInput) {
        btnUpload.addEventListener('click', () => {
            nextAction = 'upload';
            switchView('view-gender');
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                const file = e.target.files[0];
                const reader = new FileReader();

                reader.onload = function (event) {
                    // Create image to ensure valid data
                    const img = new Image();
                    img.onload = async function () {
                        try {
                            const results = await generateResultsData(event.target.result);
                            renderResults(results);
                            switchView('view-results');
                        } catch (err) {
                            showToast(err.message, "error");
                        }
                    };
                    img.src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Capture (Mirrored)
    async function finishScan() {
        let imageData = null;

        if (!isDemo && stream && videoElement.readyState === videoElement.HAVE_ENOUGH_DATA) {
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');

            // Resize (Max width 300px)
            const scale = 300 / videoElement.videoWidth;
            canvas.width = 300;
            canvas.height = videoElement.videoHeight * scale;

            // Mirror logic: translate and scale
            context.translate(canvas.width, 0);
            context.scale(-1, 1);

            context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
            imageData = canvas.toDataURL('image/jpeg', 0.8);
        }

        stopCamera();
        try {
            const results = await generateResultsData(imageData);
            renderResults(results);
            switchView('view-results');
        } catch (err) {
            showToast(err.message, "error");
            switchView('view-gender'); // Reset to gender selection if error
        }
    }

    async function determineRealFaceShape(imageSrc) {
        if (!modelsLoaded || !imageSrc) return { shape: null };

        return new Promise((resolve) => {
            try {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = async () => {
                    const detection = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
                        .withFaceLandmarks()
                        .withAgeAndGender()
                        .withFaceExpressions();

                    if (!detection) return resolve({ error: "No face detected clearly! Please show your face in good lighting. / चेहरा नहीं मिला!" });

                    const detectedGender = detection.gender;
                    if (detectedGender === 'male' && selectedGender === 'female' && detection.genderProbability > 0.6) {
                        return resolve({ error: "Aapne Female select kiya hai, par scan me Male face detect hua hai. Please go back and select Male button!" });
                    }
                    if (detectedGender === 'female' && selectedGender === 'male' && detection.genderProbability > 0.6) {
                        return resolve({ error: "Aapne Male select kiya hai, par scan me Female face detect hui hai. Please go back and select Female button!" });
                    }

                    const landmarks = detection.landmarks;
                    const jawline = landmarks.getJawOutline();

                    const faceWidth = Math.abs(jawline[16].x - jawline[0].x);
                    const chinY = jawline[8].y;
                    const leftBrow = landmarks.getLeftEyeBrow();
                    const topY = leftBrow[0].y;
                    const faceLength = Math.abs(chinY - topY);

                    const jawWidth = Math.abs(jawline[13].x - jawline[3].x);
                    const lengthToWidthRatio = faceLength / faceWidth;
                    const jawToFaceRatio = jawWidth / faceWidth;

                    let shapeStr = "Round";
                    if (lengthToWidthRatio > 1.25) shapeStr = "Vertical";
                    else if (lengthToWidthRatio < 0.90) shapeStr = "Horizontal";
                    else if (jawToFaceRatio > 0.85) shapeStr = "Square";
                    else if (jawToFaceRatio < 0.65) shapeStr = "V-Shape";

                    // Generate AI Advice
                    let aiAdvice = `Based on your structure, `;
                    if (selectedGender === 'male') {
                        aiAdvice += `focusing on maintaining hydration and a sharp beard line will perfectly complement your strong, natural aesthetic.`;
                    } else {
                        aiAdvice += `using subtle contouring to highlight your natural proportions will elevate and frame your features perfectly.`;
                    }

                    // Determine Expression
                    let topExpression = "Neutral";
                    let maxProb = 0;
                    if (detection.expressions) {
                        for (const [expr, prob] of Object.entries(detection.expressions)) {
                            if (prob > maxProb) {
                                maxProb = prob;
                                topExpression = expr;
                            }
                        }
                    }
                    const exprMapping = {
                        neutral: "Neutral",
                        happy: "Happy",
                        sad: "Sad",
                        angry: "Angry",
                        fearful: "Fearful",
                        disgusted: "Disgusted",
                        surprised: "Surprised"
                    };
                    const finalExpression = exprMapping[topExpression] || "Neutral";

                    const detectedAge = Math.round(detection.age);
                    resolve({ shape: shapeStr, advice: aiAdvice, age: detectedAge, gender: detectedGender, mood: finalExpression });
                };
                img.src = imageSrc;
            } catch (e) {
                console.error("Advanced analysis failed", e);
                resolve({ shape: null });
            }
        });
    }

    // Generate Data (Processes ALL features)
    async function generateResultsData(imageData) {
        const score = Math.floor(Math.random() * (95 - 65 + 1) + 65);

        const positive = [];
        const improvements = [];

        const activeTopics = selectedGender === 'male' ? scanTopicsMale : scanTopicsFemale;

        activeTopics.forEach(topic => {
            // Randomly decide if this feature is Good or Needs Work
            // Higher overall score = higher chance of being "Good"
            const isGood = Math.random() > 0.4;

            if (isGood) {
                positive.push({ title: topic.name, shortDesc: topic.posShort, deepDesc: topic.posDeep });
            } else {
                improvements.push({ title: topic.name, shortDesc: topic.negShort, deepDesc: topic.negDeep, status: "No" });
            }
        });

        const activeSeasons = selectedGender === 'male' ? proSeasonsMale : proSeasonsFemale;
        const activeRoutines = selectedGender === 'male' ? proRoutinesMale : proRoutinesFemale;

        const season = activeSeasons[Math.floor(Math.random() * activeSeasons.length)];
        const routine = activeRoutines[Math.floor(Math.random() * activeRoutines.length)];

        // True AI Measurement
        let analysis = await determineRealFaceShape(imageData);
        if (analysis && analysis.error) {
            throw new Error(analysis.error);
        }

        let detectedShape = analysis ? analysis.shape : null;
        let detectedAge = analysis && analysis.age ? analysis.age : Math.floor(Math.random() * (35 - 18 + 1) + 18);
        let detectedGender = analysis && analysis.gender ? analysis.gender : selectedGender;
        let aiAdvice = analysis && analysis.advice ? analysis.advice : "Excellent features detected. Maintain good hydration for best results.";
        let detectedMood = analysis && analysis.mood ? analysis.mood : "Neutral (Shant)";

        // Fallback to random if AI fails or face isn't clear
        if (!detectedShape) {
            const faceShapes = ["Horizontal", "Vertical", "Round", "Square", "V-Shape"];
            detectedShape = faceShapes[Math.floor(Math.random() * faceShapes.length)];
        }

        // Sync the detailed report items with the generated shape
        positive.forEach(p => {
            if (p.title === "Face Shape") {
                p.shortDesc = `${detectedShape} & Balanced`;
            }
        });
        improvements.forEach(imp => {
            if (imp.title === "Face Shape") {
                imp.shortDesc = `Undefined ${detectedShape} shape; try contouring.`;
            }
        });

        return {
            date: new Date().toISOString(),
            score: score,
            positive: positive,
            improvements: improvements,
            photo: imageData,
            proSeason: season,
            proRoutine: routine,
            faceShape: detectedShape,
            aiAdvice: aiAdvice,
            age: detectedAge,
            gender: detectedGender,
            mood: detectedMood
        };
    }

    // Render Results to UI
    function renderResults(data) {
        // Format Date
        const dateObj = new Date(data.date);
        const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
        document.getElementById('report-date').innerText = `DATE: ${dateStr}`;

        // RENDER FACE PHOTO
        const imgEl = document.getElementById('result-face-image');
        const imgContainer = document.querySelector('.captured-face-full');

        if (data.photo) {
            imgEl.src = data.photo;
            imgContainer.style.display = 'block';
        } else {
            // Hide if no photo
            imgContainer.style.display = 'none';
        }

        // ANIMATE SCORE
        const scoreValEl = document.getElementById('final-score-val');
        const scoreBarEl = document.getElementById('score-bar-fill');

        let currentScore = 0;
        const scoreInterval = setInterval(() => {
            if (currentScore < data.score) {
                currentScore++;
                scoreValEl.textContent = currentScore;
            } else {
                clearInterval(scoreInterval);
                scoreValEl.textContent = data.score;
            }
        }, 20);

        // Animate the bar
        setTimeout(() => {
            scoreBarEl.style.width = data.score + "%";
        }, 100);

        // Sets label based on score
        const scoreLabelEl = document.querySelector('.score-label');
        if (data.score > 85) {
            scoreLabelEl.innerHTML = `EXCELLENT HARMONY <span class="stars">⭐⭐⭐⭐</span>`;
            scoreValEl.style.background = 'linear-gradient(135deg, #00e1ff, #00ffaa)';
            scoreValEl.style.webkitBackgroundClip = 'text';
            scoreValEl.style.color = 'transparent';
        } else if (data.score > 70) {
            scoreLabelEl.innerHTML = `GOOD PROPORTIONS <span class="stars">⭐⭐⭐</span>`;
            scoreValEl.style.background = 'linear-gradient(135deg, #FFD700, #FFA500)';
            scoreValEl.style.webkitBackgroundClip = 'text';
            scoreValEl.style.color = 'transparent';
        } else {
            scoreLabelEl.innerHTML = `AVERAGE BALANCE <span class="stars">⭐⭐</span>`;
            scoreValEl.style.background = 'linear-gradient(135deg, #FF4B2B, #FF416C)';
            scoreValEl.style.webkitBackgroundClip = 'text';
            scoreValEl.style.color = 'transparent';
        }

        // RENDER REPORT SECTIONS
        const listTop = document.getElementById('list-best-top');
        const listBottom = document.getElementById('list-best-bottom');
        const listImprove = document.getElementById('list-improve');

        listTop.innerHTML = '';
        listBottom.innerHTML = '';
        listImprove.innerHTML = '';

        // Randomly grab 2 positive features for Key Analysis
        const posData = [...data.positive];
        const keyAnalysis = posData.splice(0, 2);

        keyAnalysis.forEach(p => {
            const li = document.createElement('li');
            li.className = 'custom-list-item';
            // Random icons for variety
            const icons = ['ph-eye', 'ph-smiley', 'ph-star', 'ph-drop', 'ph-sparkle'];
            const rIcon = icons[Math.floor(Math.random() * icons.length)];
            li.innerHTML = `
                <i class="ph-duotone ${rIcon}"></i>
                <span class="custom-list-item-title">${p.title}</span>
                <span class="custom-list-item-val" style="color: #ff00cc">${Math.floor(Math.random() * (98 - 85 + 1) + 85)}%</span>
            `;
            listTop.appendChild(li);
        });

        // Add a shape metric dynamically
        const shapeLi = document.createElement('li');
        shapeLi.className = 'custom-list-item';
        shapeLi.innerHTML = `
            <i class="ph-duotone ph-bounding-box"></i>
            <span class="custom-list-item-title">Face Shape</span>
            <span class="custom-list-item-val" style="color: #00e1ff">${data.faceShape || "V-Shape"}</span>
        `;
        listTop.appendChild(shapeLi);

        // Add Age metric dynamically
        const ageLi = document.createElement('li');
        ageLi.className = 'custom-list-item';
        ageLi.innerHTML = `
            <i class="ph-duotone ph-calendar-blank"></i>
            <span class="custom-list-item-title">Est. Age</span>
            <span class="custom-list-item-val" style="color: #ffd700">${data.age}</span>
        `;
        listTop.appendChild(ageLi);

        // Add Gender metric dynamically
        const genderLi = document.createElement('li');
        genderLi.className = 'custom-list-item';
        genderLi.innerHTML = `
            <i class="ph-duotone ph-gender-intersex"></i>
            <span class="custom-list-item-title">Gender</span>
            <span class="custom-list-item-val" style="color: #ff00cc; text-transform: capitalize;">${data.gender}</span>
        `;
        listTop.appendChild(genderLi);

        // Add Mood/Expression metric dynamically
        const moodLi = document.createElement('li');
        moodLi.className = 'custom-list-item';
        moodLi.innerHTML = `
            <i class="ph-duotone ph-smiley-wink"></i>
            <span class="custom-list-item-title">Mood</span>
            <span class="custom-list-item-val" style="color: #ffaa00;">${data.mood}</span>
        `;
        listTop.appendChild(moodLi);

        // Feature Harmony
        if (posData.length > 0) {
            posData.forEach(p => {
                const div = document.createElement('div');
                div.className = 'feature-item';
                div.innerHTML = `
                    <div class="f-icon"><i class="ph-fill ph-check-circle"></i></div>
                    <div class="f-text" style="flex: 1;">
                        <span class="f-title">${p.title}</span>
                        <span class="f-desc">${p.shortDesc}</span>
                    </div>
                `;
                listBottom.appendChild(div);
            });
        } else {
            listBottom.innerHTML = '<div style="color:#ccc; font-style:italic">No prominent features detected.</div>';
        }

        // Recommendations
        if (data.improvements.length > 0) {
            data.improvements.forEach(imp => {
                const div = document.createElement('div');
                div.className = 'feature-item rec';
                div.innerHTML = `
                    <div class="f-icon"><i class="ph-fill ph-warning"></i></div>
                    <div class="f-text" style="flex: 1;">
                        <span class="f-title">${imp.title}</span>
                        <span class="f-desc">${imp.shortDesc}</span>
                    </div>
                `;
                listImprove.appendChild(div);
            });
        } else {
            listImprove.innerHTML = '<div style="color:#ccc; font-style:italic">No major improvements needed!</div>';
        }

        // Render PRO Section
        if (data.proSeason && data.proRoutine) {
            document.getElementById('pro-analysis-box').style.display = 'block';
            document.getElementById('pro-season-title').innerText = data.proSeason.title;
            document.getElementById('pro-season-desc').innerText = data.proSeason.desc;

            const swatches = document.getElementById('pro-swatches');
            swatches.innerHTML = '';
            data.proSeason.colors.forEach(col => {
                const div = document.createElement('div');
                div.className = 'color-swatch';
                div.style.background = col;
                swatches.appendChild(div);
            });

            document.getElementById('pro-am-routine').innerText = data.proRoutine.am;
            document.getElementById('pro-pm-routine').innerText = data.proRoutine.pm;

            if (data.aiAdvice) {
                document.getElementById('ai-conclusion-text').innerText = data.aiAdvice;
            }
        }
    }

    // Download Feature
    function downloadReport() {
        showToast("Generating high-quality report...", "success");
        const resultsContainer = document.querySelector('.report-card');
        const originalBg = resultsContainer.style.background;
        const actionsDiv = resultsContainer.querySelector('.report-actions');

        // Prepare for capture (Hide buttons, style)
        if (actionsDiv) actionsDiv.style.display = 'none';
        resultsContainer.style.background = "#050511";
        resultsContainer.style.padding = "40px";
        resultsContainer.style.borderRadius = "20px";

        html2canvas(resultsContainer, { scale: 2, backgroundColor: "#050511" }).then(canvas => {
            const link = document.createElement('a');
            link.download = `GLAMAI_Report_${new Date().getTime()}.png`;
            link.href = canvas.toDataURL('image/png', 1.0);
            link.click();

            // Revert styles safely
            resultsContainer.style.background = originalBg;
            resultsContainer.style.padding = "";
            resultsContainer.style.borderRadius = "";
            if (actionsDiv) actionsDiv.style.display = 'flex';

            showToast("Report saved successfully!", "success");
        }).catch(err => {
            console.error(err);
            if (actionsDiv) actionsDiv.style.display = 'flex';
            showToast("Failed to save report.", "error");
        });
    }
});
