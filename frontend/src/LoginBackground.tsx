// Fundo decorativo do login: brilhos em gradiente e duas camadas de rede (pontos e linhas).
type Point = [number, number];

const FAR: Point[] = [
  [60, 90], [250, 40], [430, 150], [640, 60], [860, 130], [1060, 50], [1160, 220],
  [120, 300], [330, 360], [1010, 340], [60, 540], [240, 660], [520, 740], [780, 690],
  [960, 600], [1150, 520], [1090, 740],
];
const NEAR: Point[] = [
  [150, 170], [330, 110], [260, 270], [80, 420], [210, 500], [390, 590], [150, 720],
  [870, 270], [1030, 190], [1110, 400], [930, 450], [830, 580], [1040, 680], [700, 760],
];

// Liga cada par de pontos mais próximo que `max`; calculado uma única vez.
function links(points: Point[], max: number): string {
  return points
    .flatMap(([x1, y1], i) =>
      points.slice(i + 1)
        .filter(([x2, y2]) => Math.hypot(x2 - x1, y2 - y1) < max)
        .map(([x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`))
    .join("");
}

const LAYERS = [
  { name: "far", points: FAR, path: links(FAR, 260), radius: 2 },
  { name: "near", points: NEAR, path: links(NEAR, 220), radius: 3 },
];

export function LoginBackground() {
  return (
    <div className="login-bg" aria-hidden="true">
      <div className="login-glow a" />
      <div className="login-glow b" />
      {LAYERS.map((layer) => (
        <div key={layer.name} className={`login-net ${layer.name}`}>
          <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" focusable="false">
            <path d={layer.path} />
            {layer.points.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={layer.radius} />)}
          </svg>
        </div>
      ))}
    </div>
  );
}
