import { useState, useEffect, useRef, useMemo } from 'react';

const API = 'http://localhost:8080';
const TABS = ['AVL', 'RB', 'Treap', 'Splay', 'B-Tree'];
const CELL_W = 50;
const CELL_H = 38;

const SNOWFLAKES = Array.from({ length: 38 }, (_, i) => ({
  id: i,
  left: ((i * 73) % 100) + '%',
  size: 1.5 + (i % 3),
  duration: 14 + (i % 12),
  delay: -(i * 1.7),
  opacity: 0.15 + (i % 4) * 0.08,
}));

function calculateBinaryLayout(node, depth = 0, state = { x: 0 }) {
  if (!node) return null;
  const left = calculateBinaryLayout(node.left, depth + 1, state);
  const currentX = state.x * 74;
  state.x += 1;
  const right = calculateBinaryLayout(node.right, depth + 1, state);
  return {
    key: node.key,
    bf: node.bf,
    priority: node.priority,
    color: node.color,
    depth,
    x: currentX,
    y: depth * 90 + 60,
    left,
    right,
  };
}

function flattenBinary(node, list = [], edges = []) {
  if (!node) return { nodes: list, edges };
  list.push(node);
  if (node.left) {
    edges.push({ id: `${node.key}-${node.left.key}`, x1: node.x, y1: node.y, x2: node.left.x, y2: node.left.y });
    flattenBinary(node.left, list, edges);
  }
  if (node.right) {
    edges.push({ id: `${node.key}-${node.right.key}`, x1: node.x, y1: node.y, x2: node.right.x, y2: node.right.y });
    flattenBinary(node.right, list, edges);
  }
  return { nodes: list, edges };
}

function calculateBTreeLayout(node, depth = 0, state = { x: 0 }) {
  if (!node || !node.keys) return null;
  const width = node.keys.length * CELL_W;
  const y = depth * 96 + 60;
  if (!node.children || node.children.length === 0) {
    const x = state.x + width / 2;
    state.x += width + 28;
    return { id: node.keys.join('_'), keys: node.keys, depth, x, y, width, children: [] };
  }
  const children = node.children.map((ch) => calculateBTreeLayout(ch, depth + 1, state));
  const x = (children[0].x + children[children.length - 1].x) / 2;
  return { id: node.keys.join('_'), keys: node.keys, depth, x, y, width, children };
}

function flattenBTree(node, nodes = [], edges = []) {
  if (!node) return { nodes, edges };
  nodes.push(node);
  const startX = node.x - node.width / 2;
  node.children.forEach((ch, idx) => {
    const lineStartX = startX + idx * CELL_W;
    edges.push({
      id: `${node.id}-${ch.id}-${idx}`,
      x1: lineStartX,
      y1: node.y + CELL_H / 2,
      x2: ch.x,
      y2: ch.y - CELL_H / 2,
    });
    flattenBTree(ch, nodes, edges);
  });
  return { nodes, edges };
}

function findSearchPath(node, targetKey, path = []) {
  if (!node) return path;
  path.push({ x: node.x, y: node.y, key: node.key });
  if (node.keys) {
    let i = 0;
    while (i < node.keys.length && targetKey > node.keys[i]) i++;
    if (i < node.keys.length && node.keys[i] === targetKey) return path;
    if (node.children && node.children[i]) {
      return findSearchPath(node.children[i], targetKey, path);
    }
    return path;
  }
  if (targetKey === node.key) return path;
  if (targetKey < node.key) return findSearchPath(node.left, targetKey, path);
  return findSearchPath(node.right, targetKey, path);
}
export default function App() {
  const [activeTab, setActiveTab] = useState('AVL');
  const [treeData, setTreeData] = useState(null);
  const [inputMode, setInputMode] = useState('single');
  const [inputVal, setInputVal] = useState('');

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 420, y: 40 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const [hoveredKey, setHoveredKey] = useState(null);
  const [garlandPulse, setGarlandPulse] = useState(false);
  const [shootingStar, setShootingStar] = useState(null);
  const [snowball, setSnowball] = useState(null);
  const [sparks, setSparks] = useState([]);
  const [fallingNodes, setFallingNodes] = useState([]);
  const [splayTrail, setSplayTrail] = useState(null);

  const isBTree = activeTab === 'B-Tree';

  const layoutRoot = useMemo(() => {
    return isBTree ? calculateBTreeLayout(treeData) : calculateBinaryLayout(treeData);
  }, [treeData, isBTree]);

  const { nodes, edges } = useMemo(() => {
    if (!layoutRoot) return { nodes: [], edges: [] };
    return isBTree ? flattenBTree(layoutRoot) : flattenBinary(layoutRoot);
  }, [layoutRoot, isBTree]);

  const fetchTree = async (endpoint, tabOverride = activeTab) => {
    try {
      const separator = endpoint.includes('?') ? '&' : '?';
      const res = await fetch(`${API}${endpoint}${separator}type=${tabOverride}`);
      const data = await res.json();
      setTreeData(data);
      return data;
    } catch (e) {
      console.error('Server error:', e);
      return null;
    }
  };

  useEffect(() => {
    setSplayTrail(null);
    setShootingStar(null);
    fetchTree('/tree', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (sparks.length === 0 && fallingNodes.length === 0) return;
    let frameId;
    const step = () => {
      setSparks((prev) =>
        prev
          .map((s) => ({
            ...s,
            x: s.x + s.vx,
            y: s.y + s.vy,
            vy: s.vy + 0.25,
            life: s.life - 0.028,
          }))
          .filter((s) => s.life > 0)
      );
      setFallingNodes((prev) =>
        prev
          .map((n) => ({
            ...n,
            x: n.x + n.vx,
            y: n.y + n.vy,
            vy: n.vy + 0.45,
            opacity: n.opacity - 0.02,
          }))
          .filter((n) => n.opacity > 0 && n.y < 1400)
      );
      frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [sparks.length, fallingNodes.length]);

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (inputVal === '') return;
    const val = Number(inputVal);
    setInputVal('');

    if (inputMode === 'batch') {
      const n = Math.min(Math.max(1, val), 200);
      await fetchTree(`/random?n=${n}`);
      setGarlandPulse(true);
      setTimeout(() => setGarlandPulse(false), 1100);
      return;
    }

    const path = layoutRoot ? findSearchPath(layoutRoot, val) : [];
    const startPt = path.length > 0 ? { x: path[0].x, y: path[0].y - 55 } : { x: 0, y: 10 };
    const fullPath = [startPt, ...path];

    if (fullPath.length > 1) {
      setShootingStar({ x: fullPath[0].x, y: fullPath[0].y, trail: [fullPath[0]], key: val });
      for (let i = 1; i < fullPath.length; i++) {
        await new Promise((r) => setTimeout(r, 150));
        setShootingStar((prev) =>
          prev
            ? {
                ...prev,
                x: fullPath[i].x,
                y: fullPath[i].y,
                trail: [...prev.trail, fullPath[i]],
              }
            : null
        );
      }
      await new Promise((r) => setTimeout(r, 140));
    }

    const oldRootPos = layoutRoot ? { x: layoutRoot.x, y: layoutRoot.y } : null;
    await fetchTree(`/insert?key=${val}`);
    setShootingStar(null);

    if (activeTab === 'Splay' && oldRootPos && path.length > 0) {
      const lastNode = path[path.length - 1];
      setSplayTrail({ x1: lastNode.x, y1: lastNode.y, x2: oldRootPos.x, y2: oldRootPos.y });
      setTimeout(() => setSplayTrail(null), 1200);
    }
  };

  const handleDeleteNode = async (key, targetX, targetY) => {
    if (snowball) return;
    const startX = targetX - 360;
    const startY = targetY - 220;
    setSnowball({ x: startX, y: startY, active: false });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSnowball({ x: targetX, y: targetY, active: true });
      });
    });

    await new Promise((r) => setTimeout(r, 260));
    setSnowball(null);

    const burst = Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.4;
      const speed = 1.8 + Math.random() * 4.2;
      return {
        id: `${Date.now()}-${i}`,
        x: targetX,
        y: targetY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 1,
        color: i % 2 === 0 ? '#38bdf8' : '#facc15',
      };
    });
    setSparks((prev) => [...prev, ...burst]);
    setHoveredKey(null);
    await fetchTree(`/delete?key=${key}`);
  };

  const handleClear = async () => {
    if (nodes.length > 0) {
      const snapshot = nodes.map((n) => ({
        id: isBTree ? n.id : n.key,
        x: n.x,
        y: n.y,
        label: isBTree ? n.keys.join('|') : String(n.key),
        vx: (Math.random() - 0.5) * 4,
        vy: -1.5 - Math.random() * 2.5,
        opacity: 1,
      }));
      setFallingNodes(snapshot);
      setTreeData(null);
    }
    await fetchTree('/clear');
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setScale((prev) => Math.min(Math.max(0.15, prev * zoomFactor), 3));
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };
  return (
    <div
      style={{
        fontFamily: "'Inter', 'Segoe UI', sans-serif",
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        margin: 0,
        background: 'radial-gradient(circle at 50% 15%, #0f172a 0%, #060a14 70%, #02040a 100%)',
        color: '#e2e8f0',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <style>{`
        @keyframes snowfall {
          0% { transform: translateY(-10vh) translateX(0px); }
          50% { transform: translateY(50vh) translateX(14px); }
          100% { transform: translateY(110vh) translateX(-8px); }
        }
        @keyframes garlandWave {
          0% { filter: brightness(1); }
          40% { filter: brightness(1.85) drop-shadow(0 0 14px #facc15); }
          100% { filter: brightness(1); }
        }
        @keyframes pulseTarget {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.12); opacity: 1; }
        }
        .node-transition {
          transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
        }
        .edge-transition {
          transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }
      `}</style>

      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
        {SNOWFLAKES.map((f) => (
          <div
            key={f.id}
            style={{
              position: 'absolute',
              left: f.left,
              top: '-20px',
              width: `${f.size}px`,
              height: `${f.size}px`,
              borderRadius: '50%',
              background: '#e0f2fe',
              opacity: f.opacity,
              boxShadow: '0 0 6px #bae6fd',
              animation: `snowfall ${f.duration}s linear ${f.delay}s infinite`,
            }}
          />
        ))}
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '12px 24px',
          background: 'rgba(15, 23, 42, 0.58)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            padding: '4px',
            borderRadius: '10px',
            border: '1px solid rgba(148,163,184,0.12)',
          }}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '7px 15px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px',
                  transition: 'all 0.25s ease',
                  background: active ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                  color: active ? '#7dd3fc' : '#94a3b8',
                  boxShadow: active
                    ? '0 0 14px rgba(56, 189, 248, 0.35), inset 0 0 0 1px rgba(56, 189, 248, 0.5)'
                    : 'none',
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddSubmit} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              background: 'rgba(2, 6, 23, 0.5)',
              borderRadius: '8px',
              padding: '3px',
              border: '1px solid rgba(148,163,184,0.15)',
            }}
          >
            <button
              type="button"
              onClick={() => setInputMode('single')}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '12px',
                cursor: 'pointer',
                fontWeight: 600,
                background: inputMode === 'single' ? '#38bdf8' : 'transparent',
                color: inputMode === 'single' ? '#0f172a' : '#94a3b8',
              }}
            >
              {'1 \u043a\u043b\u044e\u0447'}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('batch')}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '12px',
                cursor: 'pointer',
                fontWeight: 600,
                background: inputMode === 'batch' ? '#facc15' : 'transparent',
                color: inputMode === 'batch' ? '#0f172a' : '#94a3b8',
              }}
            >
              {'\u041f\u0430\u043a\u0435\u0442 N'}
            </button>
          </div>

          <input
            type="number"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={inputMode === 'single' ? '\u041a\u043b\u044e\u0447...' : '\u041a\u043e\u043b-\u0432\u043e (N)...'}
            style={{
              padding: '7px 12px',
              width: '115px',
              borderRadius: '8px',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              background: 'rgba(2, 6, 23, 0.65)',
              color: '#f8fafc',
              outline: 'none',
              fontSize: '13px',
            }}
          />

          <button
            type="submit"
            style={{
              padding: '7px 16px',
              borderRadius: '8px',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              background: 'rgba(56, 189, 248, 0.16)',
              color: '#bae6fd',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.25)',
            }}
          >
            {'\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c'}
          </button>
        </form>

        <button
          onClick={handleClear}
          style={{
            padding: '7px 15px',
            borderRadius: '8px',
            border: '1px solid rgba(248, 113, 113, 0.45)',
            background: 'rgba(239, 68, 68, 0.16)',
            color: '#fca5a5',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 0 12px rgba(239, 68, 68, 0.2)',
          }}
        >
          {'\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c'}
        </button>

        <span style={{ fontSize: '12px', color: '#64748b', marginLeft: 'auto' }}>
          {'\u041a\u043b\u0438\u043a \u2014 \u0441\u043d\u0435\u0436\u043e\u043a | \u041f\u0435\u0440\u0435\u0442\u0430\u0441\u043a\u0438\u0432\u0430\u043d\u0438\u0435 \u2014 \u0441\u0434\u0432\u0438\u0433 | \u041a\u043e\u043b\u0451\u0441\u0438\u043a\u043e \u2014 '}
          {Math.round(scale * 100)}%
        </span>
      </div>

      <svg
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{
          flex: 1,
          width: '100%',
          zIndex: 2,
          userSelect: 'none',
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
      >
        <defs>
          <filter id="neon-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="gold-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${offset.x}, ${offset.y}) scale(${scale})`}>
          {splayTrail && (
            <line
              x1={splayTrail.x1}
              y1={splayTrail.y1}
              x2={splayTrail.x2}
              y2={splayTrail.y2}
              stroke="#facc15"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.65"
              filter="url(#gold-glow)"
            />
          )}

          {edges.map((e) => (
            <line
              key={e.id}
              className="edge-transition"
              x1={e.x1}
              y1={e.y1}
              x2={e.x2}
              y2={e.y2}
              stroke="rgba(148, 163, 184, 0.35)"
              strokeWidth="1.8"
            />
          ))}

          {!isBTree &&
            nodes.map((node) => {
              const isHovered = hoveredKey === node.key;
              const isSplayRoot = activeTab === 'Splay' && node.depth === 0;

              let fill = '#0c4a6e';
              let stroke = '#38bdf8';
              let glow = 'rgba(56, 189, 248, 0.55)';

              if (activeTab === 'RB') {
                if (node.color === 'red') {
                  fill = '#7f1d1d';
                  stroke = '#FF4D4D';
                  glow = 'rgba(255, 77, 77, 0.65)';
                } else {
                  fill = '#1E293B';
                  stroke = '#cbd5e1';
                  glow = 'rgba(203, 213, 225, 0.35)';
                }
              } else if (activeTab === 'Splay') {
                if (isSplayRoot) {
                  fill = '#713f12';
                  stroke = '#FACC15';
                  glow = 'rgba(250, 204, 21, 0.85)';
                } else {
                  fill = '#3b0764';
                  stroke = '#c084fc';
                  glow = 'rgba(192, 132, 252, 0.55)';
                }
              } else if (activeTab === 'Treap') {
                fill = '#064e3b';
                stroke = '#34d399';
                glow = 'rgba(52, 211, 153, 0.55)';
              }

              const r = activeTab === 'Treap' ? 27 : 24;
              const pulseDelay = garlandPulse ? `${node.depth * 0.12}s` : '0s';

              return (
                <g
                  key={node.key}
                  className="node-transition"
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseEnter={() => setHoveredKey(node.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteNode(node.key, node.x, node.y);
                  }}
                  style={{
                    cursor: 'pointer',
                    animation: garlandPulse ? `garlandWave 0.9s ease ${pulseDelay}` : 'none',
                  }}
                >
                  <circle r={r + 4} fill={glow} opacity="0.28" filter="url(#neon-glow)" />

                  {activeTab === 'RB' && !node.left && (
                    <>
                      <line x1="0" y1={r} x2="-14" y2={r + 18} stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
                      <circle cx="-14" cy={r + 18} r="2.5" fill="#64748b" />
                    </>
                  )}
                  {activeTab === 'RB' && !node.right && (
                    <>
                      <line x1="0" y1={r} x2="14" y2={r + 18} stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
                      <circle cx="14" cy={r + 18} r="2.5" fill="#64748b" />
                    </>
                  )}

                  <circle
                    r={r}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSplayRoot ? '2.8' : '2'}
                    filter={isSplayRoot ? 'url(#gold-glow)' : 'url(#neon-glow)'}
                  />

                  {activeTab === 'Treap' ? (
                    <>
                      <line x1={-r + 4} y1="0" x2={r - 4} y2="0" stroke="rgba(52, 211, 153, 0.45)" strokeWidth="1.2" />
                      <text y="-5" textAnchor="middle" fill="#ecfdf5" fontWeight="bold" fontSize="13">
                        {node.key}
                      </text>
                      <text y="14" textAnchor="middle" fill="#6ee7b7" fontSize="10">
                        {node.priority}
                      </text>
                    </>
                  ) : (
                    <text y="5" textAnchor="middle" fill="#f8fafc" fontWeight="bold" fontSize="13">
                      {node.key}
                    </text>
                  )}

                  {activeTab === 'AVL' && node.bf !== undefined && (
                    <g transform={`translate(${r * 0.72}, ${-r * 0.72})`}>
                      <circle r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                      <text y="3.5" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="bold">
                        {node.bf > 0 ? `+${node.bf}` : node.bf}
                      </text>
                    </g>
                  )}

                  {isHovered && (
                    <g style={{ animation: 'pulseTarget 1s infinite' }}>
                      <circle r={r + 8} fill="none" stroke="#ff4d4d" strokeWidth="1.5" strokeDasharray="5 3" />
                      <line x1={-r - 12} y1="0" x2={-r - 4} y2="0" stroke="#ff4d4d" strokeWidth="1.5" />
                      <line x1={r + 4} y1="0" x2={r + 12} y2="0" stroke="#ff4d4d" strokeWidth="1.5" />
                      <line x1="0" y1={-r - 12} x2="0" y2={-r - 4} stroke="#ff4d4d" strokeWidth="1.5" />
                      <line x1="0" y1={r + 4} x2="0" y2={r + 12} stroke="#ff4d4d" strokeWidth="1.5" />
                    </g>
                  )}
                </g>
              );
            })}
          {isBTree &&
            nodes.map((node) => {
              const startX = -node.width / 2;
              const pulseDelay = garlandPulse ? `${node.depth * 0.12}s` : '0s';
              return (
                <g
                  key={node.id}
                  className="node-transition"
                  transform={`translate(${node.x}, ${node.y})`}
                  style={{
                    animation: garlandPulse ? `garlandWave 0.9s ease ${pulseDelay}` : 'none',
                  }}
                >
                  <rect
                    x={startX}
                    y={-CELL_H / 2}
                    width={node.width}
                    height={CELL_H}
                    rx="12"
                    fill="#042f2e"
                    stroke="#2dd4bf"
                    strokeWidth="2"
                    filter="url(#neon-glow)"
                  />

                  {node.keys.map((k, idx) => {
                    const cellX = startX + idx * CELL_W;
                    const cellCenterX = cellX + CELL_W / 2;
                    const isHovered = hoveredKey === k;
                    return (
                      <g
                        key={k}
                        onMouseEnter={() => setHoveredKey(k)}
                        onMouseLeave={() => setHoveredKey(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNode(k, node.x + cellCenterX, node.y);
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        {idx > 0 && (
                          <>
                            <line
                              x1={cellX}
                              y1={-CELL_H / 2}
                              x2={cellX}
                              y2={CELL_H / 2}
                              stroke="rgba(45, 212, 191, 0.45)"
                              strokeWidth="1.5"
                            />
                            <circle cx={cellX} cy={CELL_H / 2} r="2.5" fill="#2dd4bf" />
                          </>
                        )}
                        <text x={cellCenterX} y="5" textAnchor="middle" fill="#f0fdfa" fontWeight="bold" fontSize="13">
                          {k}
                        </text>
                        {isHovered && (
                          <rect
                            x={cellX + 2}
                            y={-CELL_H / 2 + 2}
                            width={CELL_W - 4}
                            height={CELL_H - 4}
                            rx="9"
                            fill="none"
                            stroke="#ff4d4d"
                            strokeWidth="1.5"
                            strokeDasharray="4 2"
                          />
                        )}
                      </g>
                    );
                  })}
                  <circle cx={startX} cy={CELL_H / 2} r="2.5" fill="#2dd4bf" />
                  <circle cx={startX + node.width} cy={CELL_H / 2} r="2.5" fill="#2dd4bf" />
                </g>
              );
            })}

          {shootingStar && (
            <g>
              {shootingStar.trail.length > 1 && (
                <polyline
                  points={shootingStar.trail.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#gold-glow)"
                />
              )}
              <circle
                cx={shootingStar.x}
                cy={shootingStar.y}
                r="11"
                fill="#fef08a"
                stroke="#facc15"
                strokeWidth="2"
                filter="url(#gold-glow)"
              />
            </g>
          )}

          {snowball && (
            <circle
              cx={snowball.x}
              cy={snowball.y}
              r="9"
              fill="#ffffff"
              stroke="#bae6fd"
              strokeWidth="2"
              filter="url(#neon-glow)"
              style={{
                transition: snowball.active ? 'all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
              }}
            />
          )}

          {sparks.map((s) => (
            <circle
              key={s.id}
              cx={s.x}
              cy={s.y}
              r={3.2 * s.life}
              fill={s.color}
              opacity={s.life}
              filter="url(#neon-glow)"
            />
          ))}

          {fallingNodes.map((n) => (
            <g key={n.id} transform={`translate(${n.x}, ${n.y})`} opacity={n.opacity}>
              <circle r="22" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
              <text y="5" textAnchor="middle" fill="#bae6fd" fontWeight="bold" fontSize="12">
                {n.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
