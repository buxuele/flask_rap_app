// Interactive timeline component
class Timeline {
  constructor() {
    this.timelineTrack = document.getElementById("timeline-track");
    this.playhead = document.getElementById("playhead");

    this.duration = 0;
    this.zoomLevel = 1;
    this.scrollPosition = 0;

    // Loop markers
    this.loopStart = 0;
    this.loopEnd = 10; // Default 10 second loop
    this.isDragging = false;
    this.dragTarget = null;

    this.init();
  }

  init() {
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for playback time updates
    document.addEventListener("playbackTimeUpdate", (event) => {
      this.updatePlayhead(event.detail.currentTime);
    });

    // Listen for media duration loaded
    document.addEventListener("mediaDurationLoaded", (event) => {
      this.duration = event.detail.duration;
      this.loopEnd = Math.min(this.loopEnd, this.duration);
      console.log("Timeline received duration:", this.duration);
      this.render();

      // Force time scale creation after render with multiple attempts
      setTimeout(() => {
        this.createTimeScale();
      }, 100);

      setTimeout(() => {
        this.alignTimelineWithVideoPlayer();
        this.createTimeScale();
      }, 500);

      setTimeout(() => {
        this.alignTimelineWithVideoPlayer();
        this.createTimeScale();
      }, 1000);
    });

    // Listen for media loaded to trigger alignment
    document.addEventListener("mediaLoaded", (event) => {
      setTimeout(() => {
        this.alignTimelineWithVideoPlayer();
        this.render();
      }, 200);
    });

    // Listen for window resize to maintain alignment
    window.addEventListener("resize", () => {
      setTimeout(() => {
        this.alignTimelineWithVideoPlayer();
        this.createTimeScale();
      }, 100);
    });

    // Timeline click for seeking
    this.timelineTrack.addEventListener("click", (event) => {
      this.handleTimelineClick(event);
    });

    // Mouse events for dragging loop markers
    this.setupDragEvents();

    // Add zoom functionality
    this.setupZoomControls();
  }

  loadSegments(segments) {
    console.log("Setting up timeline");

    // Set default duration for timeline (will be updated when media loads)
    if (!this.duration) {
      this.duration = 300; // Default 5 minutes
      this.loopEnd = Math.min(this.loopEnd, this.duration);
    }

    // Force render to show time scale immediately
    this.render();

    // Force create time scale multiple times to ensure it appears
    setTimeout(() => {
      console.log("Force creating time scale - attempt 1");
      this.createTimeScale();
    }, 100);

    setTimeout(() => {
      console.log("Force creating time scale - attempt 2");
      this.createTimeScale();
    }, 500);

    setTimeout(() => {
      console.log("Force creating time scale - attempt 3");
      this.createTimeScale();
    }, 1000);
  }

  render() {
    // Use default duration if not set
    if (!this.duration || this.duration <= 0) {
      this.duration = 300; // 5 minutes default
    }

    console.log("Timeline render() called with duration:", this.duration);

    // Clear existing elements
    this.timelineTrack.innerHTML = "";

    // 动态调整时间轴宽度以匹配视频播放器
    this.alignTimelineWithVideoPlayer();

    // Create time scale first - this is critical for showing time marks
    this.createTimeScale();

    // Create loop region
    this.createLoopRegion();

    // Create loop markers
    this.createLoopMarkers();

    console.log("Timeline rendered with duration:", this.duration);
  }

  alignTimelineWithVideoPlayer() {
    const videoPlayer = document.getElementById("video-player");
    const audioPlayer = document.getElementById("audio-player");
    let mediaElement = null;

    // 找到当前活跃的媒体元素
    if (videoPlayer && videoPlayer.style.display !== "none") {
      mediaElement = videoPlayer;
    } else if (audioPlayer && audioPlayer.style.display !== "none") {
      mediaElement = audioPlayer;
    }

    if (mediaElement) {
      const mediaRect = mediaElement.getBoundingClientRect();

      // 设置时间轴轨道的宽度和位置以匹配媒体播放器
      this.timelineTrack.style.width = `${mediaRect.width * 0.95}px`;
      this.timelineTrack.style.left = `${
        mediaRect.left + mediaRect.width * 0.025
      }px`;
      this.timelineTrack.style.position = "fixed";

      console.log(`Timeline aligned with media player: ${mediaRect.width}px`);
    }
  }

  createTimeScale() {
    console.log("Creating time scale below timeline markers");

    // 删除已存在的时间刻度
    const existing = document.querySelectorAll(".time-label");
    existing.forEach((el) => el.remove());

    if (!this.duration || this.duration <= 0) {
      this.duration = 300;
    }

    // 获取时间轴轨道的位置
    const trackRect = this.timelineTrack.getBoundingClientRect();

    // 创建4个时间标签，放在红蓝滑杆下方
    const timeLabels = [
      { time: 0, text: "0:00", color: "#28a745" },
      {
        time: this.loopStart,
        text: this.formatTime(this.loopStart),
        color: "#ff6b6b",
      },
      {
        time: this.loopEnd,
        text: this.formatTime(this.loopEnd),
        color: "#4facfe",
      },
      {
        time: this.duration,
        text: this.formatTime(this.duration),
        color: "#6c757d",
      },
    ];

    timeLabels.forEach((label) => {
      const div = document.createElement("div");
      div.className = "time-label";
      div.textContent = label.text;

      // 计算位置，放在红蓝滑杆下方
      const leftPercent = (label.time / this.duration) * 100;
      const leftPixels = trackRect.left + (trackRect.width * leftPercent) / 100;

      div.style.cssText = `
        position: fixed !important;
        top: ${trackRect.bottom + 35}px !important;
        left: ${leftPixels}px !important;
        transform: translateX(-50%) !important;
        background: ${label.color} !important;
        color: white !important;
        padding: 4px 8px !important;
        border-radius: 4px !important;
        font-size: 12px !important;
        font-weight: 600 !important;
        z-index: 9999 !important;
        white-space: nowrap !important;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3) !important;
        display: block !important;
        visibility: visible !important;
      `;

      document.body.appendChild(div);
      console.log(`Created time label: ${label.text} at ${leftPixels}px`);
    });

    console.log("Time scale created successfully below timeline markers");
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  updatePlayhead(currentTime) {
    if (!this.duration) return;

    // Clamp current time to loop region
    const clampedTime = Math.max(
      this.loopStart,
      Math.min(currentTime, this.loopEnd)
    );
    const position = (clampedTime / this.duration) * 100;
    this.playhead.style.left = `${position}%`;
  }

  handleTimelineClick(event) {
    // Only handle clicks outside of segments for seeking
    if (event.target === this.timelineTrack) {
      const rect = this.timelineTrack.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const clickPercent = clickX / rect.width;
      const seekTime = clickPercent * this.duration;

      // Dispatch seek event
      document.dispatchEvent(
        new CustomEvent("seekRequested", {
          detail: { time: seekTime },
        })
      );
    }
  }

  setupZoomControls() {
    // Keyboard zoom controls (Ctrl + / Ctrl -)
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey) {
        if (e.key === "=" || e.key === "+") {
          e.preventDefault();
          this.zoomIn();
        } else if (e.key === "-") {
          e.preventDefault();
          this.zoomOut();
        }
      }
    });

    // Mouse wheel zoom (Ctrl + wheel)
    this.timelineTrack.addEventListener("wheel", (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          this.zoomIn();
        } else {
          this.zoomOut();
        }
      }
    });
  }

  zoomIn() {
    this.zoomLevel = Math.min(this.zoomLevel * 1.2, 10); // Max 10x zoom
    this.applyZoom();
  }

  zoomOut() {
    this.zoomLevel = Math.max(this.zoomLevel / 1.2, 0.5); // Min 0.5x zoom
    this.applyZoom();
  }

  applyZoom() {
    // Apply zoom to timeline track
    this.timelineTrack.style.width = `${this.zoomLevel * 100}%`;

    // Update all segments with new zoom
    this.render();

    // Update zoom indicator
    const zoomIndicator = document.getElementById("zoom-indicator");
    if (zoomIndicator) {
      zoomIndicator.textContent = `缩放: ${(this.zoomLevel * 100).toFixed(0)}%`;
    }

    console.log(`Timeline zoom: ${(this.zoomLevel * 100).toFixed(0)}%`);
  }

  createLoopRegion() {
    // Create the highlighted loop region
    const loopRegion = document.createElement("div");
    loopRegion.className = "loop-region";
    loopRegion.id = "loop-region";

    const startPercent = (this.loopStart / this.duration) * 100;
    const widthPercent =
      ((this.loopEnd - this.loopStart) / this.duration) * 100;

    loopRegion.style.left = `${startPercent}%`;
    loopRegion.style.width = `${widthPercent}%`;

    this.timelineTrack.appendChild(loopRegion);
  }

  createLoopMarkers() {
    // Create start marker
    const startMarker = document.createElement("div");
    startMarker.className = "loop-marker loop-start";
    startMarker.id = "loop-start-marker";
    startMarker.style.left = `${(this.loopStart / this.duration) * 100}%`;
    startMarker.innerHTML = '<div class="marker-handle">▶</div>';

    // Create end marker
    const endMarker = document.createElement("div");
    endMarker.className = "loop-marker loop-end";
    endMarker.id = "loop-end-marker";
    endMarker.style.left = `${(this.loopEnd / this.duration) * 100}%`;
    endMarker.innerHTML = '<div class="marker-handle">◀</div>';

    this.timelineTrack.appendChild(startMarker);
    this.timelineTrack.appendChild(endMarker);
  }

  setupDragEvents() {
    this.timelineTrack.addEventListener("mousedown", (e) => {
      if (e.target.closest(".loop-marker")) {
        this.isDragging = true;
        this.dragTarget = e.target.closest(".loop-marker");
        e.preventDefault();
      }
    });

    document.addEventListener("mousemove", (e) => {
      if (this.isDragging && this.dragTarget) {
        const rect = this.timelineTrack.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
        const time = (percent / 100) * this.duration;

        if (this.dragTarget.classList.contains("loop-start")) {
          this.loopStart = Math.max(0, Math.min(time, this.loopEnd - 1));
        } else if (this.dragTarget.classList.contains("loop-end")) {
          this.loopEnd = Math.max(
            this.loopStart + 1,
            Math.min(time, this.duration)
          );
        }

        this.updateLoopRegion();
        this.updateLoopPlayback();
      }
    });

    document.addEventListener("mouseup", () => {
      this.isDragging = false;
      this.dragTarget = null;
    });
  }

  updateLoopRegion() {
    const loopRegion = document.getElementById("loop-region");
    const startMarker = document.getElementById("loop-start-marker");
    const endMarker = document.getElementById("loop-end-marker");

    if (loopRegion && startMarker && endMarker) {
      const startPercent = (this.loopStart / this.duration) * 100;
      const widthPercent =
        ((this.loopEnd - this.loopStart) / this.duration) * 100;

      loopRegion.style.left = `${startPercent}%`;
      loopRegion.style.width = `${widthPercent}%`;

      startMarker.style.left = `${startPercent}%`;
      endMarker.style.left = `${(this.loopEnd / this.duration) * 100}%`;
    }

    // Update time scale to reflect new loop positions
    this.createTimeScale();
  }

  updateLoopPlayback() {
    // Notify media player about new loop region
    document.dispatchEvent(
      new CustomEvent("loopRegionChanged", {
        detail: {
          start: this.loopStart,
          end: this.loopEnd,
        },
      })
    );
  }

  getLoopRegion() {
    return {
      start: this.loopStart,
      end: this.loopEnd,
    };
  }
}
