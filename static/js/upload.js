// File upload handler
class FileUploader {
  constructor() {
    this.uploadBox = document.getElementById("upload-box");
    this.fileInput = document.getElementById("file-input");
    this.uploadBtn = document.getElementById("upload-btn");
    this.progressSection = document.getElementById("upload-progress");
    this.progressFill = document.getElementById("progress-fill");
    this.progressText = document.getElementById("progress-text");

    this.supportedFormats = ["mp3", "mp4", "wav", "m4a"];
    this.maxFileSize = 100 * 1024 * 1024; // 100MB

    this.init();
  }

  init() {
    this.setupEventListeners();
  }

  setupEventListeners() {
    // File input change
    this.fileInput.addEventListener("change", (e) => {
      this.handleFileSelect(e.target.files[0]);
    });

    // Upload button click
    this.uploadBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.fileInput.click();
    });

    // Drag and drop
    this.uploadBox.addEventListener("dragover", (e) => {
      e.preventDefault();
      this.uploadBox.classList.add("dragover");
    });

    this.uploadBox.addEventListener("dragleave", () => {
      this.uploadBox.classList.remove("dragover");
    });

    this.uploadBox.addEventListener("drop", (e) => {
      e.preventDefault();
      this.uploadBox.classList.remove("dragover");

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        this.handleFileSelect(files[0]);
      }
    });

    // Click to upload (only when clicking outside the button)
    this.uploadBox.addEventListener("click", (e) => {
      if (e.target !== this.uploadBtn) {
        this.fileInput.click();
      }
    });
  }

  handleFileSelect(file) {
    if (!file) return;

    // Validate file
    const validation = this.validateFile(file);
    if (!validation.valid) {
      this.showError(validation.error);
      return;
    }

    // Start upload
    this.uploadFile(file);
  }

  validateFile(file) {
    // Check file size
    if (file.size > this.maxFileSize) {
      return {
        valid: false,
        error: `File size too large. Maximum size is ${
          this.maxFileSize / (1024 * 1024)
        }MB.`,
      };
    }

    // Check file format
    const extension = file.name.split(".").pop().toLowerCase();
    if (!this.supportedFormats.includes(extension)) {
      return {
        valid: false,
        error: `Unsupported file format. Supported formats: ${this.supportedFormats
          .join(", ")
          .toUpperCase()}`,
      };
    }

    return { valid: true };
  }

  uploadFile(file) {
    const formData = new FormData();
    formData.append("file", file);

    // Show progress
    this.showProgress();

    // Create XMLHttpRequest for progress tracking
    const xhr = new XMLHttpRequest();

    // Track upload progress
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        const percentComplete = (e.loaded / e.total) * 100;
        this.updateProgress(percentComplete, "Uploading...");
      }
    });

    // Handle response
    xhr.addEventListener("load", () => {
      if (xhr.status === 200) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.status === "success") {
            this.updateProgress(100, "Upload complete! Processing...");

            // Dispatch upload success event
            document.dispatchEvent(
              new CustomEvent("fileUploaded", {
                detail: {
                  fileId: response.fileId,
                  filename: file.name,
                },
              })
            );
          } else {
            this.showError(response.message || "Upload failed");
          }
        } catch (error) {
          this.showError("Invalid server response");
        }
      } else {
        this.showError(`Upload failed with status: ${xhr.status}`);
      }
    });

    // Handle errors
    xhr.addEventListener("error", () => {
      this.showError("Network error during upload");
    });

    // Send request
    xhr.open("POST", "/upload");
    xhr.send(formData);
  }

  showProgress() {
    this.progressSection.style.display = "block";
    this.updateProgress(0, "Preparing upload...");
  }

  updateProgress(percent, message) {
    this.progressFill.style.width = `${percent}%`;
    this.progressText.textContent = message;
  }

  showError(message) {
    // Hide progress
    this.progressSection.style.display = "none";

    // Create error message element
    const errorDiv = document.createElement("div");
    errorDiv.className = "error-message";
    errorDiv.innerHTML = `
      <div class="error-content">
        <span class="error-icon">❌</span>
        <span class="error-text">${message}</span>
        <button class="error-close" onclick="this.parentElement.parentElement.remove()">×</button>
      </div>
    `;

    // Insert error message
    const uploadArea = document.querySelector(".upload-area");
    uploadArea.appendChild(errorDiv);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (errorDiv.parentElement) {
        errorDiv.remove();
      }
    }, 5000);

    console.error("Upload error:", message);
  }
}
