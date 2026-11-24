"use client";

import React from "react";

export interface MagicalQuillProps {
  className?: string;
  size?: number | string;
}

export const MagicalQuill: React.FC<MagicalQuillProps> = ({
  className = "",
  size = "100%",
}) => {
  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      style={{ width: size, maxWidth: "460px", aspectRatio: "1 / 1" }}
      aria-label="Illustration of an enchanted golden quill pen radiating ambient starlight and magical ink"
      role="img"
    >
      {/* Ambient background glow halo */}
      <div
        className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#30253D]/60 via-[#C6A36A]/15 to-transparent blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <svg
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10 drop-shadow-[0_15px_30px_rgba(0,0,0,0.6)]"
      >
        <defs>
          {/* Golden Plume Gradient */}
          <linearGradient id="goldFeatherGrad" x1="120" y1="420" x2="400" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#876633" />
            <stop offset="25%" stopColor="#C6A36A" />
            <stop offset="60%" stopColor="#E5C793" />
            <stop offset="85%" stopColor="#DFC08A" />
            <stop offset="100%" stopColor="#9C773D" />
          </linearGradient>

          {/* Calamus & Quill Spine Gradient */}
          <linearGradient id="spineGrad" x1="130" y1="430" x2="380" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DFC08A" />
            <stop offset="40%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#C6A36A" />
            <stop offset="100%" stopColor="#6E5023" />
          </linearGradient>

          {/* Nib Metallic Gradient */}
          <linearGradient id="nibGrad" x1="110" y1="450" x2="160" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DFC08A" />
            <stop offset="30%" stopColor="#F5E8D0" />
            <stop offset="70%" stopColor="#C6A36A" />
            <stop offset="100%" stopColor="#5E431B" />
          </linearGradient>

          {/* Radial Ink Pool Glow */}
          <radialGradient id="inkAuraGrad" cx="130" cy="445" r="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DFC08A" stopOpacity="0.4" />
            <stop offset="35%" stopColor="#C6A36A" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#30253D" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#171522" stopOpacity="0" />
          </radialGradient>

          {/* Golden Soft Filter */}
          <filter id="auraGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ============================================================ */}
        {/* 1. CELESTIAL ASTROLABE RINGS & AMBIENT RITUAL ARCS */}
        {/* ============================================================ */}
        <g opacity="0.35" className="animate-[spin_90s_linear_infinite] origin-[250px_250px]">
          <circle cx="250" cy="250" r="195" stroke="#C6A36A" strokeWidth="1" strokeDasharray="4 8" />
          <circle cx="250" cy="250" r="160" stroke="#DFC08A" strokeWidth="0.75" strokeOpacity="0.6" />
          <circle cx="250" cy="250" r="225" stroke="#C6A36A" strokeWidth="0.5" strokeDasharray="1 10" />
          {/* Subtle Astrolabe Tick Marks */}
          <line x1="250" y1="50" x2="250" y2="60" stroke="#C6A36A" strokeWidth="1.5" />
          <line x1="250" y1="440" x2="250" y2="450" stroke="#C6A36A" strokeWidth="1.5" />
          <line x1="50" y1="250" x2="60" y2="250" stroke="#C6A36A" strokeWidth="1.5" />
          <line x1="440" y1="250" x2="450" y2="250" stroke="#C6A36A" strokeWidth="1.5" />
        </g>

        {/* Reverse rotating concentric faint ring */}
        <g opacity="0.2" className="animate-[spin_120s_linear_infinite_reverse] origin-[250px_250px]">
          <circle cx="250" cy="250" r="125" stroke="#F1E7D2" strokeWidth="1" strokeDasharray="6 12" />
        </g>

        {/* ============================================================ */}
        {/* 2. INKWELL RADIAL LIGHT & DROPLET RIPPLES */}
        {/* ============================================================ */}
        <circle cx="130" cy="445" r="70" fill="url(#inkAuraGrad)" />
        {/* Luminous Ripple Rings */}
        <ellipse cx="130" cy="445" rx="38" ry="14" stroke="#C6A36A" strokeWidth="1" strokeOpacity="0.4" />
        <ellipse cx="130" cy="445" rx="55" ry="20" stroke="#C6A36A" strokeWidth="0.75" strokeDasharray="3 6" strokeOpacity="0.25" />

        {/* Suspended Golden Ink Drop */}
        <g filter="url(#auraGlow)">
          <path
            d="M130 426C130 426 125 435 125 439C125 442.3 127.2 445 130 445C132.8 445 135 442.3 135 439C135 435 130 426 130 426Z"
            fill="#DFC08A"
          />
          <circle cx="129" cy="437" r="1" fill="#FFFFFF" />
        </g>

        {/* ============================================================ */}
        {/* 3. THE GOLDEN FEATHER VANE (LOWER & UPPER VANES) */}
        {/* ============================================================ */}
        {/* Outer Feather Glow Silhouette */}
        <path
          d="M148 412 C185 365 240 280 295 180 C325 125 360 85 398 62 C385 105 370 160 335 225 C295 300 230 380 148 412 Z"
          fill="#C6A36A"
          fillOpacity="0.08"
          filter="url(#auraGlow)"
        />

        {/* Left / Upper Vane with Realistic Feather Notches */}
        <path
          d="M152 405
             C175 370 205 325 235 275
             C242 278 248 274 250 268
             C270 225 300 170 335 125
             C342 128 348 124 350 118
             C370 88 392 68 405 58
             C390 85 378 115 358 152
             C350 148 345 153 344 158
             C325 198 295 250 260 298
             C252 295 248 300 246 306
             C220 348 185 385 152 405 Z"
          fill="url(#goldFeatherGrad)"
          stroke="#E5C793"
          strokeWidth="1.2"
          strokeOpacity="0.75"
        />

        {/* Right / Lower Vane with Filigree Contour */}
        <path
          d="M158 410
             C195 385 240 340 280 285
             C286 288 292 284 295 278
             C325 228 355 170 385 110
             C392 112 396 108 398 102
             C402 82 405 65 405 58
             C395 90 375 140 342 200
             C335 198 330 202 328 208
             C295 265 250 325 200 375
             C192 372 188 376 186 382
             C172 395 158 410 158 410 Z"
          fill="url(#goldFeatherGrad)"
          fillOpacity="0.85"
          stroke="#C6A36A"
          strokeWidth="1"
          strokeOpacity="0.5"
        />

        {/* Detailed Engraved Barb Lines on Upper Vane */}
        <g stroke="#DFC08A" strokeWidth="0.8" strokeOpacity="0.45" strokeLinecap="round">
          <line x1="210" y1="315" x2="238" y2="290" />
          <line x1="230" y1="285" x2="265" y2="252" />
          <line x1="255" y1="248" x2="295" y2="212" />
          <line x1="280" y1="210" x2="322" y2="175" />
          <line x1="310" y1="168" x2="350" y2="135" />
          <line x1="340" y1="125" x2="378" y2="95" />
          <line x1="370" y1="85" x2="395" y2="68" />
        </g>

        {/* Detailed Engraved Barb Lines on Lower Vane */}
        <g stroke="#9C773D" strokeWidth="0.75" strokeOpacity="0.45" strokeLinecap="round">
          <line x1="185" y1="380" x2="168" y2="395" />
          <line x1="225" y1="335" x2="205" y2="355" />
          <line x1="260" y1="288" x2="240" y2="310" />
          <line x1="298" y1="238" x2="278" y2="262" />
          <line x1="335" y1="188" x2="315" y2="215" />
          <line x1="368" y1="138" x2="350" y2="165" />
        </g>

        {/* ============================================================ */}
        {/* 4. THE CENTRAL SHAFT & RACHIS */}
        {/* ============================================================ */}
        {/* Glowing Spine Core */}
        <path
          d="M142 422 C185 365 240 285 295 195 C345 115 385 70 405 58"
          stroke="url(#spineGrad)"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#auraGlow)"
        />
        {/* Fine Highlight Line along Rachis */}
        <path
          d="M142 422 C185 365 240 285 295 195 C345 115 385 70 405 58"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />

        {/* ============================================================ */}
        {/* 5. THE WRITING NIB & METALLIC COLLAR */}
        {/* ============================================================ */}
        {/* Collar / Ferrule Ring */}
        <path
          d="M136 414 L148 430 L154 424 L142 408 Z"
          fill="#9C773D"
          stroke="#DFC08A"
          strokeWidth="1"
        />

        {/* Nib Body with Breather Hole and Slit */}
        <path
          d="M142 418 L126 438 L120 448 L132 443 L150 426 Z"
          fill="url(#nibGrad)"
          stroke="#E5C793"
          strokeWidth="1.2"
        />
        {/* Breather Hole */}
        <circle cx="130" cy="433" r="1.8" fill="#171522" stroke="#DFC08A" strokeWidth="0.8" />
        {/* Nib Tine Slit */}
        <line x1="129" y1="435" x2="120" y2="448" stroke="#171522" strokeWidth="1" strokeLinecap="round" />
        {/* Nib Point Shimmer */}
        <circle cx="120" cy="448" r="2.5" fill="#FFFFFF" filter="url(#auraGlow)" />

        {/* ============================================================ */}
        {/* 6. FLOATING PARTICLES & STARLIGHT GLYPHS */}
        {/* ============================================================ */}
        {/* Starlight Star 1 (Near Plume Tip) */}
        <g className="animate-[pulse_3s_ease-in-out_infinite]" transform="translate(415, 48)">
          <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill="#DFC08A" />
          <circle cx="0" cy="0" r="1.5" fill="#FFFFFF" />
        </g>

        {/* Starlight Star 2 (Middle Arc) */}
        <g className="animate-[pulse_4s_ease-in-out_infinite_1s]" transform="translate(365, 175)">
          <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" fill="#E5C793" />
        </g>

        {/* Starlight Star 3 (Near Nib) */}
        <g className="animate-[pulse_2.5s_ease-in-out_infinite_0.5s]" transform="translate(105, 420)">
          <path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="#DFC08A" />
        </g>

        {/* Starlight Star 4 (Upper Left Orbit) */}
        <g className="animate-[pulse_3.5s_ease-in-out_infinite_1.5s]" transform="translate(200, 140)">
          <path d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="#F1E7D2" fillOpacity="0.8" />
        </g>

        {/* Fine Floating Dust Particles */}
        <circle cx="165" cy="240" r="1.5" fill="#DFC08A" opacity="0.6" />
        <circle cx="280" cy="115" r="1.2" fill="#E5C793" opacity="0.7" />
        <circle cx="340" cy="255" r="1.5" fill="#DFC08A" opacity="0.5" />
        <circle cx="215" cy="365" r="1.2" fill="#FFFFFF" opacity="0.6" />
        <circle cx="155" cy="460" r="1.4" fill="#DFC08A" opacity="0.5" />
      </svg>
    </div>
  );
};

