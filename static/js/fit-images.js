// Vercel rejects requests over 4.5 MB, so photos are shrunk in the browser when
// together they would not fit. Smaller selections are sent untouched.
(function () {
  var MAX_TOTAL_BYTES = 4 * 1024 * 1024;

  function load(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('"' + file.name + '" could not be read. Please use a JPG, PNG or WEBP photo.'));
      };
      img.src = url;
    });
  }

  function encode(img, side, quality) {
    var scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    var canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return new Promise(function (resolve) { canvas.toBlob(resolve, 'image/jpeg', quality); });
  }

  async function shrink(file, limit) {
    if (file.size <= limit) return file;
    var img = await load(file);
    var steps = [[1920, 0.85], [1600, 0.8], [1280, 0.75], [1024, 0.7], [800, 0.6]];
    for (var i = 0; i < steps.length; i++) {
      var blob = await encode(img, steps[i][0], steps[i][1]);
      if (blob && blob.size <= limit) {
        return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
      }
    }
    throw new Error('"' + file.name + '" is too large to upload. Please choose a smaller photo.');
  }

  window.plFitImages = async function (files) {
    files = Array.from(files);
    var total = files.reduce(function (sum, f) { return sum + f.size; }, 0);
    if (total <= MAX_TOTAL_BYTES) return files;
    var limit = Math.floor(MAX_TOTAL_BYTES / files.length);
    var result = [];
    for (var i = 0; i < files.length; i++) result.push(await shrink(files[i], limit));
    return result;
  };
})();
