// Main application controller
class RapLearningApp {
  constructor() {
    this.currentFileId = null;

    this.init();
  }

  init() {
    console.log("Rap Learning App initialized");

    // Initialize components
    this.uploader = new FileUploader();
    this.mediaPlayer = new MediaPlayer();
    this.timeline = new Timeline();

    // Set up event listeners
    this.setupEventListeners();
    this.setupKeyboardShortcuts();
  }

  setupEventListeners() {
    // Listen for successful file upload
    document.addEventListener("fileUploaded", (event) => {
      this.handleFileUploaded(event.detail);
    });

    // Listen for processing complete
    document.addEventListener("processingComplete", (event) => {
      this.handleProcessingComplete(event.detail);
    });
  }

  handleFileUploaded(data) {
    console.log("File uploaded:", data);
    this.currentFileId = data.fileId;
    this.currentFilename = data.filename;

    // Directly show the app interface
    this.handleProcessingComplete({
      fileId: data.fileId,
      filename: data.filename,
    });
  }

  handleProcessingComplete(data) {
    console.log("File ready:", data);

    // Hide upload section and show app interface
    document.getElementById("upload-section").style.display = "none";
    document.getElementById("app-interface").style.display = "flex";

    // Load media and setup timeline
    this.mediaPlayer.loadMedia(data.fileId, data.filename);
    this.timeline.loadSegments([]); // No segments needed

    // Start loop checking
    this.mediaPlayer.startLoopCheck();

    // Update lyrics display
    this.updateCurrentLyrics("");
  }

  updateCurrentLyrics(text) {
    const lyricsElement = document.getElementById("current-lyrics");
    if (lyricsElement) {
      lyricsElement.textContent = text;
    }
  }

  // Add keyboard shortcuts with performance optimizations
  setupKeyboardShortcuts() {
    // 使用更可靠的事件监听方式
    document.addEventListener(
      "keydown",
      (e) => {
        // 确保不是在输入框中按的空格
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
          return;
        }

        switch (e.key) {
          case " ": // Spacebar for play/pause
          case "Spacebar": // 兼容旧浏览器
            e.preventDefault();
            e.stopPropagation();
            console.log("Space key pressed, toggling play/pause");
            if (this.mediaPlayer) {
              this.mediaPlayer.togglePlayPause();
            }
            break;
        }
      },
      true
    ); // 使用捕获阶段，确保事件能被处理

    // 额外添加一个keyup事件监听，防止keydown被拦截
    document.addEventListener("keyup", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
        return;
      }

      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        console.log("Space key released, backup toggle");
        // 这里不执行toggle，避免重复触发
      }
    });

    // 同时监听window对象，确保全局捕获
    window.addEventListener("keydown", (e) => {
      if (e.key === " " && e.target === document.body) {
        e.preventDefault();
        console.log("Window space key pressed");
        if (this.mediaPlayer) {
          this.mediaPlayer.togglePlayPause();
        }
      }
    });
  }
}

// Initialize app when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.app = new RapLearningApp();

  // Setup help modal
  const helpBtn = document.getElementById("help-btn");
  const helpModal = document.getElementById("help-modal");
  const closeHelp = document.getElementById("close-help");

  if (helpBtn && helpModal && closeHelp) {
    helpBtn.addEventListener("click", () => {
      helpModal.style.display = "flex";
    });

    closeHelp.addEventListener("click", () => {
      helpModal.style.display = "none";
    });

    // Close modal when clicking outside
    helpModal.addEventListener("click", (e) => {
      if (e.target === helpModal) {
        helpModal.style.display = "none";
      }
    });
  }

  // Debug: Force create time scale after a delay to test
  setTimeout(() => {
    console.log("Debug: Attempting to create test time scale");
    const timeline = document.getElementById("timeline");
    if (timeline && window.app && window.app.timeline) {
      console.log("Debug: Timeline found, forcing time scale creation");
      window.app.timeline.createTimeScale();
    } else {
      console.log("Debug: Timeline or app not found");
    }
  }, 2000);
});
