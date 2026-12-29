import { describe, it, expect } from "vitest";
import { stripEmphasis, parseEmphasisSpans, splitKoreanBeats } from "../src/utils/subtitles";

describe("subtitle text helpers", () => {
  it("strips ** markers cleanly even when unclosed or nested", () => {
    expect(stripEmphasis("어깨 **힘 빼고** 180도 열어주세요")).toBe("어깨 힘 빼고 180도 열어주세요");
    expect(stripEmphasis("어깨 **힘 빼고 열어주세요")).toBe("어깨 힘 빼고 열어주세요");
    expect(stripEmphasis("****강조**** 테스트")).toBe("강조 테스트");
    expect(stripEmphasis("평범한 문장")).toBe("평범한 문장");
  });

  it("parses highlight spans and handles unclosed markers safely", () => {
    expect(parseEmphasisSpans("벽에서 **180도** 열기")).toEqual([
      { text: "벽에서 ", highlight: false },
      { text: "180도", highlight: true },
      { text: " 열기", highlight: false },
    ]);

    const unclosed = parseEmphasisSpans("벽에서 **180도 열기");
    expect(unclosed.map((s) => s.text).join("")).toBe("벽에서 180도 열기");
    expect(unclosed.some((s) => s.text.includes("*"))).toBe(false);

    const nested = parseEmphasisSpans("****강조**** 끝");
    expect(nested.map((s) => s.text).join("")).toBe("강조 끝");
    expect(nested.some((s) => s.text.includes("*"))).toBe(false);
  });

  it("splits long Korean narration into <=2-line beats of <=16 visible chars per line", () => {
    const longText =
      "벽을 보고 서서 양팔을 T자로 가볍게 댄 뒤 한쪽 팔을 **머리 위로** 크게 돌리며 시선으로 손끝을 따라가 주세요.";
    const beats = splitKoreanBeats(longText, 16, 2);
    expect(beats.length).toBeGreaterThanOrEqual(2);

    for (const beat of beats) {
      const lines = beat.split("\n");
      expect(lines.length).toBeLessThanOrEqual(2);
      for (const line of lines) {
        expect(stripEmphasis(line).length).toBeLessThanOrEqual(16);
      }
    }

    const joined = beats.map((b) => stripEmphasis(b).replace(/\n/g, " ")).join(" ");
    expect(joined).toContain("머리 위로");
    expect(joined).toContain("손끝을");
  });

  it("keeps short sentences in a single beat without unnecessary splitting", () => {
    const beats = splitKoreanBeats("숨을 내쉬며 **2초 유지**", 16, 2);
    expect(beats).toHaveLength(1);
    expect(beats[0]).toBe("숨을 내쉬며 **2초 유지**");
  });

  it("preserves **highlight** formatting across wrapped lines", () => {
    const beats = splitKoreanBeats("천천히 **가슴과 흉추를 활짝** 열어주세요", 14, 2);
    for (const beat of beats) {
      for (const line of beat.split("\n")) {
        const spans = parseEmphasisSpans(line);
        expect(spans.some((s) => s.text.includes("*"))).toBe(false);
      }
    }
    const allHighlighted = beats
      .flatMap((b) => parseEmphasisSpans(b.replace(/\n/g, " ")))
      .filter((s) => s.highlight)
      .map((s) => s.text.trim())
      .join(" ");
    expect(allHighlighted).toContain("가슴과");
    expect(allHighlighted).toContain("활짝");
  });
});
