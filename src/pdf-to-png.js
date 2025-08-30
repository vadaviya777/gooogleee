import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker?url';
import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

// Get DOM elements with null checks
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const conversionProgress = document.getElementById('conversionProgress');
const downloadContainer = document.getElementById('downloadContainer');
const currentPageElement = document.getElementById('currentPage');
const totalPagesElement = document.getElementById('totalPages');
const progressFill = document.querySelector('.progress-fill');
const chooseFileBtn = document.querySelector('.choose-file-btn');
const downloadBtn = downloadContainer?.querySelector('.download-btn');
const uploadDefault = document.getElementById('uploadDefault');
const uploadFileInfo = document.getElementById('uploadFileInfo');
const actionButtons = document.getElementById('actionButtons');
const addMoreBtn = document.getElementById('addMoreBtn');
const convertBtn = document.getElementById('convertBtn');
const convertAnotherBtn = document.querySelector('.convert-another-btn');
const previewContainer = document.getElementById('previewContainer');

// Advanced options elements
const advancedOptions = document.getElementById('advancedOptions');
const advancedToggle = document.getElementById('advancedToggle');
const advancedPanel = document.getElementById('advancedPanel');
const qualitySlider = document.getElementById('qualitySlider');
const qualityValue = document.getElementById('qualityValue');
const scaleSlider = document.getElementById('scaleSlider');
const scaleValue = document.getElementById('scaleValue');
const pageStart = document.getElementById('pageStart');
const pageEnd = document.getElementById('pageEnd');
const transparencyCheck = document.getElementById('transparencyCheck');

// Verify required elements exist
if (!dropZone || !fileInput || !chooseFileBtn) {
  console.error('Required DOM elements are missing');
  throw new Error('Required DOM elements are missing');
}

let downloadUrl = null;
let selectedFiles = [];
let isConverting = false;
let convertedImages = [];

// Advanced options state
let conversionOptions = {
  quality: 1.0,
  scale: 2.0,
  pageStart: null,
  pageEnd: null,
  preserveTransparency: true
};

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function createFileItemHTML(file, index) {
  return `
    <div class="file-details" data-index="${index}">
      <i class="fas fa-file-pdf file-icon"></i>
      <div class="file-info-text">
        <p class="file-name">${file.name}</p>
        <p class="file-size">${formatFileSize(file.size)}</p>
      </div>
      <button class="remove-file-btn" onclick="removeFile(${index})">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `;
}

function updateFileList() {
  if (selectedFiles.length === 0) {
    if (uploadDefault) uploadDefault.style.display = 'block';
    if (uploadFileInfo) uploadFileInfo.style.display = 'none';
    if (actionButtons) actionButtons.style.display = 'none';
    if (advancedOptions) advancedOptions.style.display = 'none';
    if (previewContainer) previewContainer.style.display = 'none';
    if (downloadContainer) downloadContainer.style.display = 'none';
    return;
  }

  if (uploadDefault) uploadDefault.style.display = 'none';
  if (uploadFileInfo) {
    uploadFileInfo.style.display = 'block';
    uploadFileInfo.innerHTML = selectedFiles.map((file, index) => 
      createFileItemHTML(file, index)
    ).join('');
  }
  if (actionButtons) actionButtons.style.display = 'flex';
  if (advancedOptions) advancedOptions.style.display = 'block';
}

function addFile(file) {
  if (file && (file.type === 'application/pdf' || file.name.endsWith('.pdf'))) {
    selectedFiles.push(file);
    updateFileList();
  }
}

window.removeFile = function(index) {
  selectedFiles.splice(index, 1);
  updateFileList();
};

function resetUpload() {
  selectedFiles = [];
  convertedImages = [];
  if (fileInput) fileInput.value = '';
  updateFileList();
  if (conversionProgress) conversionProgress.style.display = 'none';
  if (downloadContainer) downloadContainer.style.display = 'none';
  if (previewContainer) previewContainer.style.display = 'none';
  if (convertBtn) convertBtn.disabled = false;
  isConverting = false;
  if (downloadUrl) {
    URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
  }
}

function showConversionComplete() {
  if (uploadFileInfo) {
    uploadFileInfo.innerHTML = `
      <div class="conversion-complete">
        <i class="fas fa-check-circle success-icon"></i>
        <h3>Conversion Complete!</h3>
        <p>All files have been converted successfully.</p>
      </div>
    `;
  }
}

function createImagePreview(imageData, fileName, index) {
  const previewCard = document.createElement('div');
  previewCard.className = 'preview-card';
  previewCard.innerHTML = `
    <img src="${imageData}" alt="${fileName}" class="preview-image">
    <div class="preview-info">
      <span class="preview-filename">${fileName}</span>
      <button class="preview-download-btn" onclick="downloadSingleImage('${imageData}', '${fileName}')">
        <i class="fas fa-download"></i>
        Download
      </button>
    </div>
  `;
  return previewCard;
}

window.downloadSingleImage = function(imageData, fileName) {
  const link = document.createElement('a');
  link.href = imageData;
  link.download = fileName;
  link.click();
};

async function handlePDFConversion() {
  if (isConverting || selectedFiles.length === 0) return;
  
  try {
    isConverting = true;
    if (convertBtn) convertBtn.disabled = true;
    if (addMoreBtn) addMoreBtn.disabled = true;
    if (convertAnotherBtn) convertAnotherBtn.disabled = true;
    if (uploadFileInfo) uploadFileInfo.style.display = 'none';
    if (advancedOptions) advancedOptions.style.display = 'none';

    // Show progress immediately
    if (conversionProgress) conversionProgress.style.display = 'block';
    if (progressFill) progressFill.style.width = '0%';
    if (currentPageElement) currentPageElement.textContent = '0';
    if (downloadContainer) downloadContainer.style.display = 'none';
    if (previewContainer) {
      previewContainer.innerHTML = '';
      previewContainer.style.display = 'none';
    }
    
    const zip = new JSZip();
    const images = zip.folder("png-images");
    convertedImages = [];
    let totalPages = 0;
    let currentPage = 0;

    // Count total pages
    for (const file of selectedFiles) {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      const start = Math.max(1, parseInt(pageStart?.value) || 1);
      const end = Math.min(pdf.numPages, parseInt(pageEnd?.value) || pdf.numPages);
      totalPages += (end - start + 1);
    }

    if (totalPagesElement) totalPagesElement.textContent = totalPages;

    // Convert each file
    for (let fileIndex = 0; fileIndex < selectedFiles.length; fileIndex++) {
      const file = selectedFiles[fileIndex];
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      const fileNameWithoutExt = file.name.replace(/\.pdf$/i, '');
      const start = Math.max(1, parseInt(pageStart?.value) || 1);
      const end = Math.min(pdf.numPages, parseInt(pageEnd?.value) || pdf.numPages);

      for (let i = start; i <= end; i++) {
        currentPage++;
        if (currentPageElement) currentPageElement.textContent = currentPage;
        if (progressFill) progressFill.style.width = `${(currentPage / totalPages) * 100}%`;

        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: parseFloat(scaleSlider?.value || '2.0') });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', {
          alpha: transparencyCheck?.checked ?? true
        });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (!(transparencyCheck?.checked ?? true)) {
          context.fillStyle = 'white';
          context.fillRect(0, 0, canvas.width, canvas.height);
        }

        await page.render({ 
          canvasContext: context, 
          viewport 
        }).promise;

        const imageData = canvas.toDataURL('image/png', parseFloat(qualitySlider?.value || '100') / 100);
        const fileName = `${fileNameWithoutExt}-page-${i}.png`;
        
        convertedImages.push({ imageData, fileName });
        images.file(fileName, imageData.split(',')[1], { base64: true });
      }
    }

    // Show completion message
    showConversionComplete();
    
    // Hide progress bar after a delay
    setTimeout(() => {
      if (conversionProgress) conversionProgress.style.display = 'none';
    }, 1000);

    // Show previews
    if (previewContainer) {
      previewContainer.style.display = 'grid';
      convertedImages.forEach((image, index) => {
        previewContainer.appendChild(createImagePreview(image.imageData, image.fileName, index));
      });
    }

    // Prepare ZIP download
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
    }
    downloadUrl = URL.createObjectURL(zipBlob);

    if (downloadBtn) {
      downloadBtn.onclick = () => {
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = 'converted-images.zip';
        link.click();
      };
    }

    if (downloadContainer) downloadContainer.style.display = 'flex';
    if (actionButtons) actionButtons.style.display = 'none';
    if (convertBtn) convertBtn.disabled = false;
    if (addMoreBtn) addMoreBtn.disabled = false;
    if (convertAnotherBtn) convertAnotherBtn.disabled = false;
    isConverting = false;
  } catch (error) {
    console.error('Error converting PDF:', error);
    alert('Error converting PDF. Please try again with a different file.');
    if (actionButtons) actionButtons.style.display = 'flex';
    if (convertBtn) convertBtn.disabled = false;
    if (addMoreBtn) addMoreBtn.disabled = false;
    if (convertAnotherBtn) convertAnotherBtn.disabled = false;
    isConverting = false;
  }
}

// Event listeners with null checks
if (advancedToggle && advancedPanel) {
  advancedToggle.addEventListener('click', () => {
    advancedToggle.classList.toggle('active');
    advancedPanel.classList.toggle('active');
  });
}

if (qualitySlider && qualityValue) {
  qualitySlider.addEventListener('input', (e) => {
    qualityValue.textContent = `${e.target.value}%`;
    conversionOptions.quality = parseInt(e.target.value) / 100;
  });
}

if (scaleSlider && scaleValue) {
  scaleSlider.addEventListener('input', (e) => {
    scaleValue.textContent = `${e.target.value}x`;
    conversionOptions.scale = parseFloat(e.target.value);
  });
}

if (pageStart) {
  pageStart.addEventListener('input', (e) => {
    const value = parseInt(e.target.value);
    if (value < 1) pageStart.value = 1;
    conversionOptions.pageStart = value;
  });
}

if (pageEnd) {
  pageEnd.addEventListener('input', (e) => {
    conversionOptions.pageEnd = parseInt(e.target.value);
  });
}

if (transparencyCheck) {
  transparencyCheck.addEventListener('change', (e) => {
    conversionOptions.preserveTransparency = e.target.checked;
  });
}

if (dropZone) {
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files);
    files.forEach(file => addFile(file));
  });
}

if (chooseFileBtn && fileInput) {
  chooseFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => addFile(file));
  });
}

if (addMoreBtn) {
  addMoreBtn.addEventListener('click', () => {
    if (!isConverting && fileInput) {
      fileInput.click();
    }
  });
}

if (convertBtn) {
  convertBtn.addEventListener('click', () => {
    if (!isConverting) {
      handlePDFConversion();
    }
  });
}

if (convertAnotherBtn) {
  convertAnotherBtn.addEventListener('click', () => {
    if (!isConverting) {
      resetUpload();
    }
  });
}