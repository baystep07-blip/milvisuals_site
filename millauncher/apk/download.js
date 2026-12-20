'use strict';

const button = document.getElementById('download');
const status = document.getElementById('status');
const progress = document.getElementById('progress');
const packageName = 'MilLauncher-Preview.apk';
const sizes = [46137344, 46137344, 46137344, 31594027];
let objectUrl = '';

button.addEventListener('click', async () => {
  if (objectUrl) {
    saveApk();
    return;
  }
  button.disabled = true;
  progress.hidden = false;
  progress.max = sizes.reduce((sum, size) => sum + size, 0);
  progress.value = 0;
  status.textContent = 'Загружаем APK. Оставь страницу открытой.';
  const parts = [];
  try {
    for (const [index, size] of sizes.entries()) {
      const response = await fetch('preview-02.part-' + index);
      if (!response.ok) throw new Error('Download failed');
      const part = await response.blob();
      if (part.size !== size) throw new Error('Incomplete download');
      parts.push(part);
      progress.value += part.size;
    }
    objectUrl = URL.createObjectURL(new Blob(parts, { type: 'application/vnd.android.package-archive' }));
    button.textContent = 'Сохранить APK';
    status.textContent = 'Файл готов. Нажми «Сохранить APK».';
  } catch {
    progress.hidden = true;
    status.textContent = 'Скачивание прервалось. Проверь подключение и попробуй ещё раз.';
  } finally {
    button.disabled = false;
  }
});

function saveApk() {
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = packageName;
  document.body.append(link);
  link.click();
  link.remove();
}

window.addEventListener('pagehide', event => {
  if (!event.persisted && objectUrl) URL.revokeObjectURL(objectUrl);
});
