// Keyboard + mouse input. The keeper answers in the same frame the key
// is pressed: this module only records intent, main.js applies it.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    // Mouse x in canvas coordinates; null until the mouse moves over the game.
    this.mouseX = null;
    // Edge-triggered actions, consumed once per frame by main.js.
    this.pressedStart = false;
    this.pressedPause = false;
    this.pressedMute = false;
    this.clicked = false;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouse = this._onMouse.bind(this);
    this._onClick = this._onClick.bind(this);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouse);
    canvas.addEventListener('mousedown', this._onClick);
  }

  _onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.left = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.right = true;
        event.preventDefault();
        break;
      case 'Space':
      case 'Enter':
        this.pressedStart = true;
        event.preventDefault();
        break;
      case 'KeyP':
      case 'Escape':
        this.pressedPause = true;
        break;
      case 'KeyM':
        this.pressedMute = true;
        break;
      case 'KeyR':
        this.pressedStart = true;
        break;
      default:
        break;
    }
  }

  _onKeyUp(event) {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.right = false;
        break;
      default:
        break;
    }
  }

  _onMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = this.canvas.width / rect.width;
    this.mouseX = (event.clientX - rect.left) * scale;
  }

  _onClick() {
    this.clicked = true;
  }

  // -1, 0 or +1 from the held keys; mouse overrides it in main.js.
  axis() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  // Clear the one-shot flags after the frame consumed them.
  consume() {
    this.pressedStart = false;
    this.pressedPause = false;
    this.pressedMute = false;
    this.clicked = false;
  }
}
