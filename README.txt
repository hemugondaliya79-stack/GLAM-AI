# GLAMAI - AI Beauty Scanner

GLAMAI is a web-based AI face analysis tool that simulates a high-tech beauty scan to provide personalized feature reports.

## Features
- **AI Simulation Scanner**: Realistic scanning visualization.
- **Detailed Reports**: Analyzes key facial features (Eyes, Jawline, Skin, etc.).
- **Princess/Glam Theme**: Premium aesthetic with polished UI.
- **Photo Upload**: Analyze existing photos or use the live camera.
- **Downloadable Reports**: Save your results as an image.

## How to Run
Due to browser security restrictions with Camera/Webcam access, this app requires a secure context (HTTPS) or `localhost`.

### Option 1: VS Code Live Server (Recommended)
1. Open this folder in VS Code.
2. Install the "Live Server" extension.
3. Right-click `index.html` and select "Open with Live Server".

### Option 2: Python Simple Server
If you have Python installed:
```bash
python -m http.server
```
Then open `http://localhost:8000` in your browser.

## Technologies
- HTML5 / CSS3 (Variables, Flexbox, Glassmorphism)
- Vanilla JavaScript (ES6+)
- [html2canvas](https://html2canvas.hertzen.com/) for report generation
- [Phosphor Icons](https://phosphoricons.com/) for iconography
