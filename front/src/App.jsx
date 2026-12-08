import { useState, useEffect, useRef } from 'react';

const API = 'http://localhost:8080';
const TABS = ['AVL', 'RB', 'Treap', 'Splay', 'B-Tree'];

function calculateBinaryLayout(node, depth = 0, state = { x: 0 }) {
  if (!node) return null;
  const left = calculateBinaryLayout(node.left, depth + 1, state);
  const currentX = state.x * 68;
  state.x += 1;
  const right = calculateBinaryLayout(node.right, depth + 1, state);
  return {
    key: node.key,
    priority: node.priority,
    color: node.color,
    x: currentX,
    y: depth * 85 + 50,
    left,
    right,
  };
}

function BinaryTreeNodes({ node, onDelete }) {
  if (!node) return null;
  const hasPriority = node.priority !== undefined;
  let fillColor = '#4f46e5';
  let strokeColor = '#312e81';
  if (node.color === 'red') {
    fillColor = '#dc2626';
    strokeColor = '#7f1d1d';
  } else if (node.color === 'black') {
    fillColor = '#1f2937';
    strokeColor = '#030712';
  }

  return (
    <g>
      {node.left && (
        <line x1={node.x} y1={node.y} x2={node.left.x} y2={node.left.y} stroke="#555" strokeWidth="2" />
      )}
      {node.right && (
        <line x1={node.x} y1={node.y} x2={node.right.x} y2={node.right.y} stroke="#555" strokeWidth="2" />
      )}
      <BinaryTreeNodes node={node.left} onDelete={onDelete} />
      <BinaryTreeNodes node={node.right} onDelete={onDelete} />
      <g
        onClick={(e) => {
          e.stopPropagation();
          onDelete(node.key);
        }}
        style={{ cursor: 'pointer' }}
      >
        <circle cx={node.x} cy={node.y} r={hasPriority ? 26 : 23} fill={fillColor} stroke={strokeColor} strokeWidth="2" />
        <text
          x={node.x}
          y={hasPriority ? node.y - 2 : node.y + 5}
          textAnchor="middle"
          fill="white"
          fontWeight="bold"
          fontSize="13"
        >
          {node.key}
        </text>
        {hasPriority && (
          <text x={node.x} y={node.y + 13} textAnchor="middle" fill="#c7d2fe" fontSize="10">
            y:{node.priority}
          </text>
        )}
      </g>
    </g>
  );
}

const CELL_W = 48;
const CELL_H = 36;

function calculateBTreeLayout(node, depth = 0, state = { x: 0 }) {
  if (!node || !node.keys) return null;
  const width = node.keys.length * CELL_W;
  const y = depth * 90 + 50;

  if (!node.children || node.children.length === 0) {
    const x = state.x + width / 2;
    state.x += width + 24;
    return { keys: node.keys, x, y, width, children: [] };
  }

  const children = node.children.map((ch) => calculateBTreeLayout(ch, depth + 1, state));
  const firstChild = children[0];
  const lastChild = children[children.length - 1];
  const x = (firstChild.x + lastChild.x) / 2;

  return { keys: node.keys, x, y, width, children };
}

function BTreeNodes({ node, onDelete }) {
  if (!node) return null;
  const startX = node.x - node.width / 2;

  return (
    <g>
      {node.children.map((ch, idx) => {
        const lineStartX = startX + idx * CELL_W;
        return (
          <line
            key={idx}
            x1={lineStartX}
            y1={node.y + CELL_H / 2}
            x2={ch.x}
            y2={ch.y - CELL_H / 2}
            stroke="#555"
            strokeWidth="2"
          />
        );
      })}
      {node.children.map((ch, idx) => (
        <BTreeNodes key={idx} node={ch} onDelete={onDelete} />
      ))}
      <g>
        {node.keys.map((k, idx) => {
          const cellX = startX + idx * CELL_W;
          return (
            <g
              key={idx}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(k);
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={cellX}
                y={node.y - CELL_H / 2}
                width={CELL_W}
                height={CELL_H}
                rx="6"
                fill="#0d9488"
                stroke="#115e59"
                strokeWidth="2"
              />
              <text
                x={cellX + CELL_W / 2}
                y={node.y + 5}
                textAnchor="middle"
                fill="white"
                fontWeight="bold"
                fontSize="13"
              >
                {k}
              </text>
            </g>
          );
        })}
      </g>
    </g>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('AVL');
  const [treeData, setTreeData] = useState(null);
  const [inputVal, setInputVal] = useState('');
  const [randomCount, setRandomCount] = useState(10);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 350, y: 30 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const fetchTree = async (endpoint) => {
    try {
      const separator = endpoint.includes('?') ? '&' : '?';
      const res = await fetch(`${API}${endpoint}${separator}type=${activeTab}`);
      const data = await res.json();
      setTreeData(data);
    } catch (e) {
      console.error('Server error:', e);
    }
  };

  useEffect(() => {
    fetchTree('/tree');
  }, [activeTab]);

  const handleInsert = (e) => {
    e.preventDefault();
    if (inputVal === '') return;
    fetchTree(`/insert?key=${inputVal}`);
    setInputVal('');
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

  const isBTree = activeTab === 'B-Tree';
  const layoutRoot = isBTree ? calculateBTreeLayout(treeData) : calculateBinaryLayout(treeData);

  return (
    <div style={{ fontFamily: 'sans-serif', height: '100vh', display: 'flex', flexDirection: 'column', margin: 0 }}>
      <div style={{ display: 'flex', gap: '8px', padding: '10px 20px', background: '#f3f4f6', borderBottom: '1px solid #ddd' }}>
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 'bold',
              background: activeTab === tab ? '#4f46e5' : '#e5e7eb',
              color: activeTab === tab ? 'white' : '#1f2937',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '15px', padding: '12px 20px', borderBottom: '1px solid #eee', alignItems: 'center', flexWrap: 'wrap' }}>
        <form onSubmit={handleInsert} style={{ display: 'flex', gap: '6px' }}>
          <input
            type="number"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={'\u041a\u043b\u044e\u0447...'}
            style={{ padding: '6px', width: '90px' }}
          />
          <button type="submit" style={{ padding: '6px 12px', cursor: 'pointer' }}>
            {'\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c'}
          </button>
        </form>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <input
            type="number"
            value={randomCount}
            onChange={(e) => setRandomCount(e.target.value)}
            style={{ padding: '6px', width: '60px' }}
          />
          <button onClick={() => fetchTree(`/random?n=${randomCount}`)} style={{ padding: '6px 12px', cursor: 'pointer' }}>
            {'\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c N \u0441\u043b\u0443\u0447\u0430\u0439\u043d\u044b\u0445'}
          </button>
        </div>

        <button
          onClick={() => fetchTree('/clear')}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontWeight: 'bold',
          }}
        >
          {'\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c \u0434\u0435\u0440\u0435\u0432\u043e'}
        </button>

        <span style={{ fontSize: '13px', color: '#666', marginLeft: 'auto' }}>
          {'\u041a\u043b\u0438\u043a \u043f\u043e \u0443\u0437\u043b\u0443 \u2014 \u0443\u0434\u0430\u043b\u0438\u0442\u044c | \u041f\u0435\u0440\u0435\u0442\u0430\u0441\u043a\u0438\u0432\u0430\u043d\u0438\u0435 \u043c\u044b\u0448\u044c\u044e \u2014 \u0434\u0432\u0438\u0433\u0430\u0442\u044c | \u041a\u043e\u043b\u0451\u0441\u0438\u043a\u043e \u2014 \u043c\u0430\u0441\u0448\u0442\u0430\u0431'} ({Math.round(scale * 100)}%)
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
          background: '#fafafa',
          userSelect: 'none',
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
      >
        <g transform={`translate(${offset.x}, ${offset.y}) scale(${scale})`}>
          {isBTree ? (
            <BTreeNodes node={layoutRoot} onDelete={(key) => fetchTree(`/delete?key=${key}`)} />
          ) : (
            <BinaryTreeNodes node={layoutRoot} onDelete={(key) => fetchTree(`/delete?key=${key}`)} />
          )}
        </g>
      </svg>
    </div>
  );
}
