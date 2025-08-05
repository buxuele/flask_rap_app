// Media player component
class MediaPlayer {
  constructor() {
    this.videoPlayer = document.getElementById("video-player");
    this.audioPlayer = document.getElementById("audio-player");
    this.mediaPlaceholder = document.getElementById("media-placeholder");
    this.playPauseBtn = null; // 移除对不存在按钮的引用

    this.currentPlayer = null;
    this.isLoopMode = true; // Always in loop mode with new system
    this.loopStart = 0;
    this.loopEnd = 10;
    this.loopCheckInterval = null;

    this.init();
  }

  init() {
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Speed control (removed, using default speed)
    // Play/pause button (removed, using space key only)

    // Listen for timeupdate to sync with timeline
    [this.videoPlayer, this.audioPlayer].forEach((player) => {
      player.addEventListener("timeupdate", () => {
        if (player === this.currentPlayer) {
          this.handleTimeUpdate();
        }
      });

      player.addEventListener("loadedmetadata", () => {
        if (player === this.currentPlayer) {
          this.handleMediaLoaded();
        }
      });
    });

    // Listen for loop region changes from timeline
    document.addEventListener("loopRegionChanged", (event) => {
      this.loopStart = event.detail.start;
      this.loopEnd = event.detail.end;
      this.isLoopMode = true;

      // Start playing from loop start
      this.seekTo(this.loopStart);
      this.play();

      console.log(
        `Loop region set: ${this.loopStart.toFixed(
          2
        )}s - ${this.loopEnd.toFixed(2)}s`
      );
    });

    // Listen for seek requests from timeline
    document.addEventListener("seekRequested", (event) => {
      this.seekTo(event.detail.time);
    });
  }

  loadMedia(fileId, filename = "") {
    console.log("Loading media for file ID:", fileId, "filename:", filename);

    // Hide placeholder
    this.mediaPlaceholder.style.display = "none";

    // Determine if it's a video file based on extension
    const isVideoFile = filename && /\.(mp4|mov|avi|webm)$/i.test(filename);

    if (isVideoFile) {
      // Load as video
      console.log("Loading as video file");
      this.audioPlayer.style.display = "none";
      this.videoPlayer.style.display = "block";
      this.currentPlayer = this.videoPlayer;
      this.videoPlayer.src = `/media/${fileId}`;

      // Handle video load errors (fallback to audio)
      this.videoPlayer.addEventListener(
        "error",
        (e) => {
          console.log("Video failed to load, trying audio...", e);
          this.videoPlayer.style.display = "none";
          this.audioPlayer.style.display = "block";
          this.currentPlayer = this.audioPlayer;
          this.audioPlayer.src = `/media/${fileId}`;
          this.audioPlayer.load();
        },
        { once: true }
      );

      this.videoPlayer.load();
    } else {
      // Load as audio
      console.log("Loading as audio file");
      this.videoPlayer.style.display = "none";
      this.audioPlayer.style.display = "block";
      this.currentPlayer = this.audioPlayer;
      this.audioPlayer.src = `/media/${fileId}`;
      this.audioPlayer.load();
    }

    // Dispatch media loaded event
    document.dispatchEvent(
      new CustomEvent("mediaLoaded", {
        detail: { fileId: fileId, filename: filename },
      })
    );
  }

  handleMediaLoaded() {
    const duration = this.currentPlayer.duration;
    console.log("Media loaded, duration:", duration);

    // Update timeline with real duration
    if (duration && duration > 0) {
      // Dispatch event with duration info
      document.dispatchEvent(
        new CustomEvent("mediaDurationLoaded", {
          detail: { duration: duration },
        })
      );
    } else {
      // If duration is not available immediately, try again after a short delay
      setTimeout(() => {
        const retryDuration = this.currentPlayer.duration;
        if (retryDuration && retryDuration > 0) {
          document.dispatchEvent(
            new CustomEvent("mediaDurationLoaded", {
              detail: { duration: retryDuration },
            })
          );
        }
      }, 500);
    }
  }

  togglePlayPause() {
    if (!this.currentPlayer) return;

    if (this.currentPlayer.paused) {
      this.play();
    } else {
      this.pause();
    }
  }

  play() {
    if (!this.currentPlayer) return;

    this.currentPlayer.play();
    console.log("Media playing");
  }

  pause() {
    if (!this.currentPlayer) return;

    this.currentPlayer.pause();
    console.log("Media paused");
  }

  playSegment(segment) {
    if (!this.currentPlayer) return;

    console.log("Playing segment:", segment);

    this.isLoopMode = true;
    this.loopSegment = segment;

    // Jump to segment start
    this.currentPlayer.currentTime = segment.start;
    this.play();

    // Start loop checking
    this.startLoopCheck();
  }

  startLoopCheck() {
    if (this.loopCheckInterval) {
      clearInterval(this.loopCheckInterval);
    }

    this.loopCheckInterval = setInterval(() => {
      if (this.isLoopMode && this.currentPlayer) {
        const currentTime = this.currentPlayer.currentTime;

        // Check if we've reached the end of the loop region
        if (currentTime >= this.loopEnd) {
          // Jump back to the start of loop region
          this.currentPlayer.currentTime = this.loopStart;
        }

        // Also check if we've gone before the start (in case of manual seeking)
        if (currentTime < this.loopStart) {
          this.currentPlayer.currentTime = this.loopStart;
        }
      }
    }, 100); // Check every 100ms for smooth looping
  }

  exitLoopMode() {
    this.isLoopMode = false;
    this.loopSegment = null;

    if (this.loopCheckInterval) {
      clearInterval(this.loopCheckInterval);
      this.loopCheckInterval = null;
    }

    console.log("Exited loop mode");
  }

  handleTimeUpdate() {
    if (!this.currentPlayer) return;

    const currentTime = this.currentPlayer.currentTime;

    // Dispatch time update event for timeline synchronization
    document.dispatchEvent(
      new CustomEvent("playbackTimeUpdate", {
        detail: { currentTime: currentTime },
      })
    );

    // Update lyrics based on current time (if not in loop mode)
    if (!this.isLoopMode) {
      this.updateCurrentLyrics(currentTime);
    }
  }

  updateCurrentLyrics(currentTime) {
    // This will be implemented when we have actual segments
    // For now, just dispatch an event
    document.dispatchEvent(
      new CustomEvent("requestLyricsUpdate", {
        detail: { currentTime: currentTime },
      })
    );
  }

  seekTo(time) {
    if (!this.currentPlayer) return;

    this.currentPlayer.currentTime = time;
  }

  getCurrentTime() {
    return this.currentPlayer ? this.currentPlayer.currentTime : 0;
  }

  getDuration() {
    return this.currentPlayer ? this.currentPlayer.duration : 0;
  }

  setPlaybackRate(rate) {
    if (!this.currentPlayer) return;
    this.currentPlayer.playbackRate = rate;
    console.log(`Playback speed set to ${rate}x`);
  }

  setVolume(volume) {
    if (!this.currentPlayer) return;
    this.currentPlayer.volume = Math.max(0, Math.min(1, volume));
  }

  getPlaybackRate() {
    return this.currentPlayer ? this.currentPlayer.playbackRate : 1;
  }

  isPlaying() {
    return this.currentPlayer && !this.currentPlayer.paused;
  }
}
