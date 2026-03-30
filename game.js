const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// --- КЛАССЫ СНАРЯДОВ ---

class Bullet extends Entity {
  constructor(x, y, vx, vy, damage, type = "default") {
    super(x, y, 4, "yellow");
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.type = type;
    this.angle = Math.atan2(vy, vx); // Угол для отрисовки направленных снарядов
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    if (this.type === "railgun") {
      // Рейлган — длинный луч
      ctx.fillStyle = "cyan";
      ctx.fillRect(-10, -2, 20, 4);
      ctx.shadowBlur = 10;
      ctx.shadowColor = "cyan";
    } else if (this.type === "rocket") {
      // Ракета — треугольник с огнем
      ctx.fillStyle = "#ff6600"; // Огонь
      ctx.beginPath();
      ctx.arc(-8, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "gray"; // Корпус
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5);
      ctx.lineTo(-5, 5);
      ctx.fill();
    } else if (this.type === "shotgun") {
      // Дробовик — шарики
      ctx.fillStyle = "#ddd";
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Пистолет/Пулемет
      ctx.fillStyle = "yellow";
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// --- ОБНОВЛЕННЫЕ КЛАССЫ ОРУЖИЯ ---

class Weapon {
  constructor(name, damage, fireRate, bulletSpeed, type) {
    this.name = name;
    this.level = 1;
    this.baseDamage = damage;
    this.baseFireRate = fireRate;
    this.bulletSpeed = bulletSpeed;
    this.type = type;
    this.lastShot = 0;
  }

  get damage() {
    return (
      this.baseDamage *
      (1 + (this.level - 1) * 0.5) *
      game.playerModifiers.damage
    );
  }
  get fireRate() {
    return this.baseFireRate * game.playerModifiers.fireRate;
  }

  shoot(player, target) {
    const now = Date.now();
    if (now - this.lastShot < this.fireRate) return null;
    this.lastShot = now;
    const angle = Math.atan2(target.y - player.y, target.x - player.x);
    return this.createBullets(player, angle);
  }

  createBullets(player, angle) {
    return [
      new Bullet(
        player.x,
        player.y,
        Math.cos(angle) * this.bulletSpeed,
        Math.sin(angle) * this.bulletSpeed,
        this.damage,
        this.type,
      ),
    ];
  }
}

// Конкретные виды оружия
class Pistol extends Weapon {
  constructor() {
    super("Пистолет", 10, 800, 7, "default");
  }
}
class MachineGun extends Weapon {
  constructor() {
    super("Пулемет", 5, 200, 10, "default");
  }
}
class Railgun extends Weapon {
  constructor() {
    super("Рейлган", 60, 2000, 18, "railgun");
  }
}
class Rocket extends Weapon {
  constructor() {
    super("Ракетница", 40, 2500, 5, "rocket");
  }
}
class Shotgun extends Weapon {
  constructor() {
    super("Дробовик", 8, 1200, 7, "shotgun");
  }
  createBullets(player, angle) {
    let b = [];
    for (let i = -1; i <= 1; i++) {
      const a = angle + i * 0.2;
      b.push(
        new Bullet(
          player.x,
          player.y,
          Math.cos(a) * this.bulletSpeed,
          Math.sin(a) * this.bulletSpeed,
          this.damage,
          "shotgun",
        ),
      );
    }
    return b;
  }
}

// --- ГЛАВНЫЙ ОБЪЕКТ ИГРЫ ---

const game = {
  // ... (остальные свойства как в прошлом ответе)
  player: {
    x: canvas.width / 2,
    y: canvas.height / 2,
    hp: 100,
    maxHp: 100,
    speed: 3,
    xp: 0,
    xpNext: 10,
    lvl: 1,
  },
  playerModifiers: { damage: 1, fireRate: 1, moveSpeed: 1 },
  weapons: [new Pistol()],
  enemies: [],
  bullets: [],
  time: 0,
  isPaused: false,
  target: { x: canvas.width / 2, y: canvas.height / 2 },

  init() {
    window.addEventListener("mousedown", (e) => {
      if (!this.isPaused) {
        this.target.x = e.clientX;
        this.target.y = e.clientY;
      }
    });
    this.loop();
  },

  // Отрисовка интерфейса прямо на Canvas
  drawGUI() {
    // Полоса маны (XP) сверху
    const xpPercent = this.player.xp / this.player.xpNext;
    ctx.fillStyle = "#333";
    ctx.fillRect(0, 0, canvas.width, 10);
    ctx.fillStyle = "#00d4ff";
    ctx.fillRect(0, 0, canvas.width * xpPercent, 10);

    // Текст статов
    ctx.fillStyle = "white";
    ctx.font = "16px Arial";
    ctx.fillText(
      `HP: ${Math.ceil(this.player.hp)}/${this.player.maxHp}`,
      20,
      40,
    );
    ctx.fillText(`LVL: ${this.player.lvl}`, 20, 60);
    ctx.fillText(`Оружие: ${this.weapons.length}`, 20, 80);
  },

  update() {
    if (this.isPaused) return;

    this.time += 1 / 60;

    // Логика движения, стрельбы и столкновений (как в прошлом коде)
    // ... (код обновления игрока и врагов остается прежним)

    // Автоматическая стрельба по ближайшему врагу
    if (this.enemies.length > 0) {
      // Находим реально ближайшего, а не первого в списке
      let nearest = this.enemies[0];
      let minDist = Infinity;
      this.enemies.forEach((en) => {
        const d = Math.hypot(en.x - this.player.x, en.y - this.player.y);
        if (d < minDist) {
          minDist = d;
          nearest = en;
        }
      });

      this.weapons.forEach((w) => {
        const b = w.shoot(this.player, nearest);
        if (b) this.bullets.push(...b);
      });
    }

    // Обновление пуль
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      this.bullets[i].update();
      if (
        this.bullets[i].x < 0 ||
        this.bullets[i].x > canvas.width ||
        this.bullets[i].y < 0 ||
        this.bullets[i].y > canvas.height
      ) {
        this.bullets.splice(i, 1);
      }
    }

    // Спавн врагов
    if (Math.random() < 0.02 + this.time / 500) this.spawnEnemy();

    // Проверка уровня
    if (this.player.xp >= this.player.xpNext) {
      this.player.lvl++;
      this.player.xp = 0;
      this.player.xpNext *= 1.3;
      this.levelUp();
    }

    // Столкновения (упрощенно для примера)
    this.enemies.forEach((en, ei) => {
      en.update(this.player);
      this.bullets.forEach((bu, bi) => {
        if (Math.hypot(bu.x - en.x, bu.y - en.y) < en.radius) {
          en.hp -= bu.damage;
          this.bullets.splice(bi, 1);
          if (en.hp <= 0) {
            this.enemies.splice(ei, 1);
            this.player.xp += 2;
          }
        }
      });
    });
  },

  draw() {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    this.enemies.forEach((e) => e.draw());
    this.bullets.forEach((b) => b.draw());

    // Игрок
    ctx.fillStyle = "cyan";
    ctx.fillRect(this.player.x - 10, this.player.y - 10, 20, 20);

    this.drawGUI();
  },

  loop() {
    this.update();
    this.draw();
    requestAnimationFrame(() => this.loop());
  },
};

// Вспомогательный класс для отрисовки
class Entity {
  constructor(x, y, radius, color) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
  }
  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}
// Запуск
game.init();
