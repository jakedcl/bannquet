'use client';

import Markdown, { defaultUrlTransform } from 'react-markdown';

/** Assistant answers only: bold, lists, and http(s) links. Raw HTML stays text. */
export function AskMarkdown({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 text-body text-ink">
      <Markdown
        skipHtml
        urlTransform={(url) => (/^https?:\/\//i.test(url) ? defaultUrlTransform(url) : '')}
        components={{
          p: ({ children }) => <p className="whitespace-pre-wrap">{children}</p>,
          strong: ({ children }) => <strong className="font-bold">{children}</strong>,
          em: ({ children }) => <em>{children}</em>,
          ul: ({ children }) => <ul className="list-disc pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5">{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          a: ({ href, children }) =>
            href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className="underline">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
