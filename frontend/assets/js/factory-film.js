// Factory film: the custom play button starts the video and hands over to the native controls.
export function initFactoryFilm(root) {
  if (!root) return;
  const video = root.querySelector('video');
  const play = root.querySelector('.fplay');
  if (!video || !play) return;

  play.addEventListener('click', () => {
    video.controls = true;
    root.classList.add('is-playing');
    const p = video.play();
    if (p && p.catch) p.catch(() => {}); // if playback is blocked, the native controls are still there
    video.focus({ preventScroll: true });
  });

  video.addEventListener('ended', () => {
    root.classList.remove('is-playing');
    video.controls = false;
    play.focus({ preventScroll: true });
  });
}
