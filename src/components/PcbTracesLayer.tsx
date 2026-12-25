import React from 'react';
import type { ComponentId } from '../data/portfolioData';

interface PcbTracesLayerProps {
  hovered: ComponentId | null;
  active: ComponentId | null;
  unlocking: ComponentId | null;
  pendingTarget: ComponentId | null;
}

// Electric currents strictly follow real copper trace lanes on motherboard-base.png (1344x756).
// Every path flows in authentic signal direction: source pin edge -> destination edge (zero overflow).
const SIGNAL_BUSES: Record<ComponentId, string[]> = {
  // Top VRM chokes -> downward into CPU top edge (y = 240)
  cpu: [
    'M 572 212 L 572 224 L 590 240',
    'M 612 212 L 612 222 L 624 240',
    'M 654 212 L 654 240',
    'M 704 206 L 686 224 L 686 240',
    'M 742 206 L 716 232 L 716 240',
    'M 756 206 L 732 230 L 732 240',
  ],

  // Upper DDR5 slot left/top -> left into CPU right edge (x = 762), clearing (820, 240) mounting hole
  'ram-1': [
    'M 1018 204 L 1018 194 L 986 162 L 822 162 L 772 212 L 762 222',
    'M 1006 204 L 1006 196 L 978 168 L 826 168 L 780 214 L 762 232',
    'M 994 204 L 994 198 L 970 174 L 830 174 L 788 216 L 762 242',
    'M 874 220 L 856 220 L 842 206 L 802 206 L 774 234 L 762 234',
    'M 874 252 L 860 252 L 840 272 L 762 272',
    'M 874 268 L 852 268 L 838 282 L 762 282',
    'M 874 284 L 848 284 L 836 296 L 762 296',
    'M 874 302 L 842 302 L 830 314 L 762 314',
    'M 874 322 L 836 322 L 824 334 L 762 334',
    'M 874 346 L 836 346 L 826 356 L 762 356',
  ],

  // Lower DDR5 slot left -> left into CPU right edge (x = 762), strictly above (820, 529) mounting hole
  'ram-2': [
    'M 874 398 L 838 398 L 824 384 L 762 384',
    'M 874 414 L 834 414 L 820 400 L 762 400',
    'M 874 430 L 830 430 L 816 416 L 762 416',
    'M 874 446 L 826 446 L 812 432 L 762 432',
    'M 874 462 L 822 462 L 808 448 L 762 448',
    'M 874 478 L 818 478 L 804 464 L 762 464',
    'M 874 494 L 834 494 L 812 472 L 762 472',
  ],

  // M.2 2280 top/left -> up-left into CPU bottom-right, strictly below (820, 529) mounting hole
  ssd: [
    'M 1026 590 L 1026 570 L 802 570 L 748 516 L 748 498',
    'M 1012 590 L 1012 576 L 796 576 L 742 522 L 742 504',
    'M 998 590 L 998 582 L 790 582 L 736 528 L 736 508',
    'M 882 612 L 856 612 L 788 544 L 734 544 L 734 510',
    'M 882 624 L 848 624 L 780 556 L 728 556 L 728 512',
    'M 882 638 L 840 638 L 774 572 L 722 520 L 722 512',
  ],

  // Blower fan right/bottom-right -> right into CPU left edge (x = 578), clearing (525, 240) hole
  fan: [
    'M 452 200 L 544 200 L 564 220 L 564 264 L 578 264',
    'M 442 324 L 478 324 L 500 346 L 552 346 L 564 334 L 578 334',
    'M 434 342 L 474 342 L 494 362 L 554 362 L 570 346 L 578 346',
    'M 424 358 L 470 358 L 488 376 L 556 376 L 574 358 L 578 358',
    'M 412 372 L 466 372 L 482 388 L 558 388 L 578 368',
  ],

  // BIOS QFP-64 right pins -> up-right into CPU left edge (x = 578), clearing (525, 529) hole
  bios: [
    'M 378 558 L 420 558 L 456 522 L 456 440 L 496 400 L 578 400',
    'M 378 568 L 426 568 L 464 530 L 464 446 L 502 408 L 578 408',
    'M 378 578 L 432 578 L 472 538 L 472 480 L 578 480',
    'M 378 588 L 438 588 L 480 546 L 480 488 L 578 488',
    'M 378 598 L 444 598 L 488 554 L 488 496 L 578 496',
  ],

  // CR2032 CMOS cell -> BIOS bottom-right pins & CPU bottom-left RTC
  cmos: [
    'M 480 638 L 424 638 L 408 622 L 378 622',
    'M 480 652 L 420 652 L 402 634 L 378 634',
    'M 564 606 L 584 586 L 584 510 L 598 496',
    'M 576 618 L 596 598 L 596 516 L 606 506',
  ],

  // 8-pin power header top pins -> upward into CPU bottom edge (y = 522..524)
  battery: [
    'M 702 656 L 702 632 L 642 572 L 642 522',
    'M 714 656 L 714 624 L 652 562 L 652 522',
    'M 726 656 L 726 616 L 662 552 L 662 524',
    'M 738 656 L 738 608 L 672 542 L 672 524',
    'M 750 656 L 750 600 L 682 532 L 682 522',
  ],

  // Top-left USB-A (MESAJ) -> down left of blower fan -> right under fan -> up-right into CPU left
  'io-anon': [
    'M 92 178 L 132 178 L 152 198 L 152 372 L 182 402 L 426 402 L 464 364 L 578 364',
    'M 92 190 L 126 190 L 146 210 L 146 376 L 178 408 L 430 408 L 468 370 L 578 370',
    'M 92 204 L 120 204 L 140 224 L 140 380 L 174 414 L 434 414 L 472 376 L 578 376',
  ],

  // MAIL USB-C -> right/down under fan -> up-right into CPU left
  'io-email': [
    'M 84 280 L 126 280 L 146 300 L 146 390 L 176 420 L 438 420 L 476 382 L 578 382',
    'M 84 294 L 120 294 L 140 314 L 140 394 L 172 426 L 442 426 L 480 388 L 578 388',
  ],

  // GITHUB USB-C -> down-right under fan -> up-right into CPU left
  'io-github': [
    'M 84 366 L 128 366 L 194 432 L 446 432 L 484 394 L 578 394',
    'M 84 380 L 122 380 L 190 448 L 440 448 L 486 402 L 578 402',
  ],

  // LINKEDIN USB-C -> right/down-right above BIOS -> into CPU left
  'io-linkedin': [
    'M 84 456 L 198 456 L 228 486 L 578 486',
    'M 84 470 L 192 470 L 216 494 L 578 494',
  ],

  // INSTAGRAM bottom-left port -> up-right left of BIOS -> into CPU bottom-left
  'io-resume': [
    'M 92 552 L 154 552 L 206 500 L 578 500',
    'M 92 568 L 160 568 L 220 508 L 578 508',
  ],
  'io-instagram': [
    'M 92 552 L 154 552 L 206 500 L 578 500',
    'M 92 568 L 160 568 L 220 508 L 578 508',
  ],
};

export const PcbTracesLayer: React.FC<PcbTracesLayerProps> = ({
  hovered,
  active,
  unlocking,
  pendingTarget,
}) => {
  return (
    <svg
      viewBox="0 0 1344 756"
      className="absolute inset-0 w-full h-full pointer-events-none select-none z-10"
      aria-hidden="true"
    >
      <defs>
        <filter id="pcbSignalGlow" filterUnits="userSpaceOnUse" x="0" y="0" width="1344" height="756">
          <feGaussianBlur stdDeviation="2.0" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {(Object.entries(SIGNAL_BUSES) as [ComponentId, string[]][]).map(([target, paths]) => {
        if (!paths.length) return null;
        // Strict hover / active / unlocking / pending visibility — ZERO idle startup flood!
        const isHot =
          hovered === target ||
          active === target ||
          unlocking === target ||
          pendingTarget === target;
        if (!isHot) return null;

        return (
          <g key={target} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {paths.map((d, idx) => (
              <React.Fragment key={`${target}-${idx}`}>
                <path
                  d={d}
                  pathLength={100}
                  stroke="#4ade80"
                  strokeWidth="1.5"
                  opacity="0.34"
                />
                <path
                  d={d}
                  pathLength={100}
                  stroke="#a7f3d0"
                  strokeWidth="2.1"
                  filter="url(#pcbSignalGlow)"
                  opacity={0.95}
                  className="trace-signal-active"
                  style={{
                    animationDuration: `${1.05 + ((idx * 37) % 7) * 0.12}s`,
                    animationDelay: `-${((idx * 53) % 11) * 0.13}s`,
                  }}
                />
              </React.Fragment>
            ))}
          </g>
        );
      })}
    </svg>
  );
};
