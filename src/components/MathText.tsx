import katex from 'katex';
import React from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  type: 'text' | 'bold' | 'inline-math' | 'display-math';
  content: string;
}

/**
 * Splits a string into plain text, **bold** segments, $$...$$ display math, and $...$ inline math.
 * Handles escaped dollar signs (\$) inside math cleanly by scanning character-by-character.
 */
function parseSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      // Parse **bold** within plain text
      const boldRegex = /\*\*([^*]+)\*\*/g;
      let lastIdx = 0;
      let match: RegExpExecArray | null;
      while ((match = boldRegex.exec(textBuf)) !== null) {
        if (match.index > lastIdx) {
          segments.push({ type: 'text', content: textBuf.slice(lastIdx, match.index) });
        }
        segments.push({ type: 'bold', content: match[1] });
        lastIdx = match.index + match[0].length;
      }
      if (lastIdx < textBuf.length) {
        segments.push({ type: 'text', content: textBuf.slice(lastIdx) });
      }
      textBuf = '';
    }
  };

  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuf += '$';
      i += 2;
      continue;
    }

    if (input[i] === '$') {
      const isDisplay = input[i + 1] === '$';
      const delimLen = isDisplay ? 2 : 1;
      let j = i + delimLen;
      let foundClose = false;

      while (j < input.length) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 2;
          continue;
        }
        if (isDisplay && input[j] === '$' && input[j + 1] === '$') {
          foundClose = true;
          break;
        }
        if (!isDisplay && input[j] === '$') {
          foundClose = true;
          break;
        }
        j++;
      }

      if (foundClose) {
        flushText();
        const mathContent = input.slice(i + delimLen, j);
        segments.push({
          type: isDisplay ? 'display-math' : 'inline-math',
          content: mathContent,
        });
        i = j + delimLen;
        continue;
      }
    }

    textBuf += input[i];
    i++;
  }

  flushText();
  return segments;
}

export const MathText: React.FC<MathTextProps> = React.memo(({ text, className = '' }) => {
  const segments = React.useMemo(() => parseSegments(text), [text]);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
        }
        if (seg.type === 'bold') {
          return (
            <strong key={idx} className="font-extrabold text-amber-300">
              {seg.content}
            </strong>
          );
        }
        const html = katex.renderToString(seg.content, {
          displayMode: seg.type === 'display-math',
          throwOnError: false,
          strict: false,
        });
        return (
          <span
            key={idx}
            className={seg.type === 'display-math' ? 'block my-1.5' : 'inline-block align-baseline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
});

MathText.displayName = 'MathText';
