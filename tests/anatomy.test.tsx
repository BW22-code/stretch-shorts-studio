// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup } from "@testing-library/react";

vi.mock("remotion", () => ({
  Img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
  OffthreadVideo: (props: React.VideoHTMLAttributes<HTMLVideoElement>) => <video {...props} />,
  Loop: ({
    durationInFrames,
    children,
  }: {
    durationInFrames: number;
    children: React.ReactNode;
  }) => (
    <div data-testid="remotion-loop" data-loop-frames={durationInFrames}>
      {children}
    </div>
  ),
  staticFile: (p: string) => `/${p}`,
}));

import { MUSCLE_IDS, type MuscleId } from "../src/schema/episode";
import { SAFE_ZONE } from "../src/theme/tokens";
import { AnatomyOverlay, MUSCLE_VIEW_COVERAGE } from "../src/components/AnatomyOverlay";
import { SilhouetteFront } from "../src/components/anatomy/SilhouetteFront";
import { SilhouetteBack } from "../src/components/anatomy/SilhouetteBack";
import { SilhouetteSide } from "../src/components/anatomy/SilhouetteSide";

afterEach(() => {
  cleanup();
});

describe("Box-free SVG Anatomy Library", () => {
  it("covers all 12 MuscleIds across front, back, and side views with data-muscle SVG nodes", () => {
    for (const muscle of MUSCLE_IDS) {
      const views = MUSCLE_VIEW_COVERAGE[muscle];
      expect(views.length).toBeGreaterThanOrEqual(1);

      for (const view of views) {
        const Component =
          view === "front"
            ? SilhouetteFront
            : view === "back"
              ? SilhouetteBack
              : SilhouetteSide;
        const { container, unmount } = render(
          <Component activeMuscles={[muscle]} pulseOpacity={0.85} accentColor="#FB7185" />
        );
        const target = container.querySelector(`[data-muscle="${muscle}"]`);
        expect(target, `Expected ${muscle} in ${view} silhouette`).not.toBeNull();
        expect(target?.getAttribute("data-active")).toBe("true");
        unmount();
      }
    }
  });

  it("marks non-selected muscles as data-active=false", () => {
    const { container } = render(
      <SilhouetteBack activeMuscles={["thoracic"]} pulseOpacity={0.8} accentColor="#FB7185" />
    );
    const active = container.querySelector('[data-muscle="thoracic"]');
    const inactive = container.querySelector('[data-muscle="lumbar"]');
    expect(active?.getAttribute("data-active")).toBe("true");
    expect(inactive?.getAttribute("data-active")).toBe("false");
  });

  it("renders AnatomyOverlay with zero rectangular borders or opaque card boxes and inside safe zone", () => {
    const { container, getByText } = render(
      <AnatomyOverlay
        view="back"
        muscles={["thoracic", "shoulders"] as MuscleId[]}
        label="흉추 · 어깨"
        position="top-left"
        accent="coral"
        frame={20}
        fps={30}
        durationInFrames={90}
      />
    );

    expect(getByText("흉추 · 어깨")).toBeTruthy();

    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toBeNull();

    // Zero rectangular box / border / solid opaque card background
    expect(root.style.border).toBe("");
    expect(root.style.borderWidth).toBe("");
    expect(root.style.backgroundColor).toBe("");

    // Safe-zone check: upper-left / mid-left, never touching right action stack (x >= 910)
    const left = parseFloat(root.style.left);
    const top = parseFloat(root.style.top);
    const width = parseFloat(root.style.width);
    expect(left).toBeGreaterThanOrEqual(SAFE_ZONE.anatomyLeft);
    expect(top).toBeGreaterThanOrEqual(240);
    expect(left + width).toBeLessThan(SAFE_ZONE.rightActionEdge);
  });

  it("automatically zooms SVG viewBox tightly onto upper/core/lower regions and renders kinetic stretch animation", () => {
    const upper = render(
      <AnatomyOverlay
        view="side"
        muscles={["thoracic", "chest"] as MuscleId[]}
        label="흉추 · 가슴 열기"
        zoom="auto"
        motion="auto"
        theme="warm-wellness"
        frame={24}
        fps={30}
        durationInFrames={90}
      />
    );

    const svg = upper.container.querySelector("svg[data-zoom-region]");
    expect(svg?.getAttribute("data-zoom-region")).toBe("upper");
    const viewBox = svg?.getAttribute("viewBox") ?? "";
    const [, , vbW, vbH] = viewBox.split(" ").map(Number);
    // Zoomed viewBox must be less than half the full 420 height so upper body renders >2x bigger
    expect(vbH).toBeLessThan(210);
    expect(vbW).toBeLessThan(200);

    // Kinetic muscle movement overlay must render animated stretch vector/waves
    const kinetic = upper.container.querySelector('[data-testid="kinetic-muscle-motion"]');
    expect(kinetic).not.toBeNull();
    expect(kinetic?.getAttribute("data-motion")).toBe("open");

    // Soft Korean label instead of stiff uppercase English "TARGET"
    expect(upper.queryByText("TARGET")).toBeNull();
    expect(upper.getByText("자극 부위")).toBeTruthy();
    cleanup();

    const lower = render(
      <AnatomyOverlay
        view="back"
        muscles={["calves", "ankles_arch"] as MuscleId[]}
        label="종아리 · 발목"
        zoom="auto"
        motion="auto"
        theme="warm-wellness"
        frame={24}
        fps={30}
        durationInFrames={90}
      />
    );
    const lowerSvg = lower.container.querySelector("svg[data-zoom-region]");
    expect(lowerSvg?.getAttribute("data-zoom-region")).toBe("lower");
    const lowerKinetic = lower.container.querySelector('[data-testid="kinetic-muscle-motion"]');
    expect(lowerKinetic?.getAttribute("data-motion")).toBe("pump");
  });

  it("renders photorealistic 3D anatomy PNG via mediaSrc with 2.5D breathing motion and zero box", () => {
    const { container, getByText } = render(
      <AnatomyOverlay
        view="side"
        muscles={["thoracic", "chest"] as MuscleId[]}
        label="흉추 · 대흉근 열기"
        mediaSrc="anatomy/wall-thoracic-3d.png"
        theme="warm-wellness"
        frame={24}
        fps={30}
        durationInFrames={90}
      />
    );
    const mediaEl = container.querySelector('[data-testid="anatomy-3d-media"]');
    expect(mediaEl).not.toBeNull();
    expect(mediaEl?.getAttribute("data-media-kind")).toBe("image");
    expect(getByText("흉추 · 대흉근 열기")).toBeTruthy();

    const root = container.firstElementChild as HTMLElement;
    expect(root.style.border).toBe("");
    expect(root.style.backgroundColor).toBe("");
  });

  it("renders Instagram Reels top-inset Muse 3D MP4 with loop, feathered edge, and step/muscle pill", () => {
    const { container, getByText } = render(
      <AnatomyOverlay
        view="side"
        muscles={["thoracic", "chest"] as MuscleId[]}
        label="흉추 · 대흉근 열기"
        stepBadge="01"
        layout="top-inset"
        mediaSrc="anatomy/muse-thoracic.mp4"
        mediaDurationSec={4}
        theme="warm-wellness"
        frame={30}
        fps={30}
        durationInFrames={210}
      />
    );

    const mediaEl = container.querySelector('[data-testid="anatomy-3d-media"]');
    expect(mediaEl?.getAttribute("data-media-kind")).toBe("video");
    expect(mediaEl?.getAttribute("data-layout")).toBe("top-inset");

    // 4s Muse clip inside 7s segment must loop cleanly without freezing
    const loopEl = container.querySelector('[data-testid="remotion-loop"]');
    expect(loopEl).not.toBeNull();
    expect(Number(loopEl?.getAttribute("data-loop-frames"))).toBe(120);

    // Muted video element so Muse audio never clashes with Korean voiceover
    const videoEl = container.querySelector("video") as HTMLVideoElement | null;
    expect(videoEl).not.toBeNull();
    expect(videoEl?.muted).toBe(true);

    // Refined editorial step + muscle pill right below the feathered seam
    expect(getByText("01")).toBeTruthy();
    expect(getByText("흉추 · 대흉근 열기")).toBeTruthy();
    const pill = container.querySelector('[data-testid="top-inset-label-pill"]') as HTMLElement | null;
    expect(pill).not.toBeNull();
    const pillTop = parseFloat(pill!.style.top);
    // Inside Instagram Reels 4:5 profile grid crop (285..1635) and safe zone
    expect(pillTop).toBeGreaterThanOrEqual(285);
    expect(pillTop).toBeLessThanOrEqual(SAFE_ZONE.bottom);
  });
});

