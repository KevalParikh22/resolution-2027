(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function computeRadarPoints(values, radius, cx, cy, maxVal) {
    var count = values.length;
    var cap = maxVal || 10;
    var pts = [];
    for (var i = 0; i < count; i++) {
      var raw = Number(values[i]);
      var v = isNaN(raw) ? 0 : Math.max(0, Math.min(cap, raw));
      var angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      var r = (v / cap) * radius;
      pts.push({
        x: Math.round((cx + Math.cos(angle) * r) * 100) / 100,
        y: Math.round((cy + Math.sin(angle) * r) * 100) / 100,
        angle: angle,
        value: v
      });
    }
    return pts;
  }

  function pointsToAttr(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      out.push(pts[i].x + ',' + pts[i].y);
    }
    return out.join(' ');
  }

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function renderWheelOfLife(domains, currentScores, targetScores, options) {
    var opts = options || {};
    var size = opts.size || 320;
    var cx = size / 2;
    var cy = size / 2;
    var radius = opts.radius || (size * 0.31);
    var labelRadius = radius + (opts.labelOffset || 30);
    var focusSet = {};
    var i;

    if (Array.isArray(opts.focusIds)) {
      for (i = 0; i < opts.focusIds.length; i++) {
        focusSet[opts.focusIds[i]] = true;
      }
    }

    var currentVals = [];
    var targetVals = [];
    var ariaParts = [];
    for (i = 0; i < domains.length; i++) {
      var d = domains[i];
      var cv = currentScores && currentScores[d.id] !== undefined ? currentScores[d.id] : 5;
      currentVals.push(cv);
      if (targetScores && targetScores[d.id] !== undefined) {
        targetVals.push(targetScores[d.id]);
        ariaParts.push(d.shortLabel + ' ' + cv + ' to ' + targetScores[d.id]);
      } else {
        ariaParts.push(d.shortLabel + ' ' + cv);
      }
    }

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + size + ' ' + size,
      width: '100%',
      height: '100%',
      class: 'radar-svg',
      role: 'img',
      'aria-label': 'Wheel of Life scores: ' + ariaParts.join(', ')
    });

    // Concentric guide rings (2, 4, 6, 8, 10)
    var rings = [2, 4, 6, 8, 10];
    for (var rIdx = 0; rIdx < rings.length; rIdx++) {
      var ringVals = [];
      for (i = 0; i < domains.length; i++) ringVals.push(rings[rIdx]);
      var ringPts = computeRadarPoints(ringVals, radius, cx, cy, 10);
      svg.appendChild(svgEl('polygon', {
        points: pointsToAttr(ringPts),
        fill: rIdx === rings.length - 1 ? '#FDFAF3' : 'none',
        stroke: rIdx === rings.length - 1 ? '#DCCFB3' : '#ECE3D0',
        'stroke-width': rIdx === rings.length - 1 ? 1.25 : 1
      }));
    }

    // Ring tick numbers along top spoke
    for (var tIdx = 0; tIdx < rings.length; tIdx++) {
      var val = rings[tIdx];
      var ty = cy - (val / 10) * radius;
      svg.appendChild(svgEl('text', {
        x: cx + 4,
        y: ty + 3,
        'font-size': 8.5,
        fill: '#94A3B8',
        'font-family': 'system-ui, -apple-system, sans-serif'
      }, val));
    }

    // Spokes and axis labels
    var outerPts = computeRadarPoints(domains.map(function () { return 10; }), radius, cx, cy, 10);
    var labelPts = computeRadarPoints(domains.map(function () { return 10; }), labelRadius, cx, cy, 10);
    for (i = 0; i < domains.length; i++) {
      var dom = domains[i];
      var isFocused = Boolean(focusSet[dom.id]);
      svg.appendChild(svgEl('line', {
        x1: cx,
        y1: cy,
        x2: outerPts[i].x,
        y2: outerPts[i].y,
        stroke: isFocused ? '#C7D0E6' : '#ECE3D0',
        'stroke-width': isFocused ? 1.5 : 1
      }));

      var cosA = Math.cos(labelPts[i].angle);
      var anchor = 'middle';
      if (cosA > 0.25) anchor = 'start';
      else if (cosA < -0.25) anchor = 'end';

      svg.appendChild(svgEl('text', {
        x: labelPts[i].x,
        y: labelPts[i].y + 4,
        'text-anchor': anchor,
        'font-size': isFocused ? 10.5 : 9.8,
        'font-weight': isFocused ? 700 : 500,
        fill: isFocused ? '#1D3461' : '#475569',
        'font-family': 'system-ui, -apple-system, sans-serif'
      }, dom.shortLabel));
    }

    // Gold dividers between life-area groups (Work, Relationships, Health, Fun)
    for (i = 0; i < domains.length; i++) {
      var prev = domains[(i + domains.length - 1) % domains.length];
      if (!domains[i].group || prev.group === domains[i].group) continue;
      var divAngle = (Math.PI * 2 * (i - 0.5)) / domains.length - Math.PI / 2;
      svg.appendChild(svgEl('line', {
        x1: cx,
        y1: cy,
        x2: Math.round((cx + Math.cos(divAngle) * (radius + 10)) * 100) / 100,
        y2: Math.round((cy + Math.sin(divAngle) * (radius + 10)) * 100) / 100,
        stroke: '#D4AF37',
        'stroke-width': 1.25,
        'stroke-dasharray': '3 3'
      }));
    }

    // 2027 Target polygon (optional dual overlay)
    if (targetVals.length === domains.length) {
      var targetPts = computeRadarPoints(targetVals, radius, cx, cy, 10);
      svg.appendChild(svgEl('polygon', {
        points: pointsToAttr(targetPts),
        fill: 'rgba(212, 175, 55, 0.22)',
        stroke: '#B8901F',
        'stroke-width': 2,
        'stroke-linejoin': 'round'
      }));
      for (i = 0; i < targetPts.length; i++) {
        if (focusSet[domains[i].id]) {
          svg.appendChild(svgEl('circle', {
            cx: targetPts[i].x,
            cy: targetPts[i].y,
            r: 4,
            fill: '#B8901F',
            stroke: '#FFFFFF',
            'stroke-width': 1.5
          }));
        }
      }
    }

    // 2026 Current polygon
    var curPts = computeRadarPoints(currentVals, radius, cx, cy, 10);
    svg.appendChild(svgEl('polygon', {
      points: pointsToAttr(curPts),
      fill: targetVals.length ? 'rgba(100, 116, 139, 0.10)' : 'rgba(29, 52, 97, 0.16)',
      stroke: targetVals.length ? '#64748B' : '#1D3461',
      'stroke-width': targetVals.length ? 1.75 : 2,
      'stroke-dasharray': targetVals.length ? '4 3' : null,
      'stroke-linejoin': 'round'
    }));

    for (i = 0; i < curPts.length; i++) {
      var focused = Boolean(focusSet[domains[i].id]);
      svg.appendChild(svgEl('circle', {
        cx: curPts[i].x,
        cy: curPts[i].y,
        r: focused ? 3.8 : 2.8,
        fill: targetVals.length ? '#64748B' : (focused ? '#1D3461' : '#1D3461'),
        stroke: '#FFFFFF',
        'stroke-width': 1.2
      }));
    }

    return svg;
  }

  var charts = {
    computeRadarPoints: computeRadarPoints,
    renderWheelOfLife: renderWheelOfLife
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = charts;
  } else {
    root.RP = root.RP || {};
    root.RP.charts = charts;
  }
})(typeof window !== 'undefined' ? window : globalThis);
