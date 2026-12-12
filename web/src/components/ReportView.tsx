import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Icon } from "./Icon";

interface Props {
  source: string;
  title: string;
}

export function ReportView({ source, title }: Props) {
  const [copied, setCopied] = useState(false);
  const chars = source.length;
  const minutes = Math.max(1, Math.round(chars / 420));

  const copy = () => {
    const pending = navigator.clipboard?.writeText(source);
    if (!pending) return;
    void pending.then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <article className="report">
      <header className="report-head">
        <div className="report-title">
          <span className="report-icon">
            <Icon name="book" size={17} />
          </span>
          <div>
            <span className="section-kicker">MARKDOWN DOCUMENT</span>
            <h3>{title}</h3>
          </div>
        </div>
        <div className="report-tools">
          <span className="report-stat">
            <Icon name="database" size={12} />
            {chars.toLocaleString()} 字符
          </span>
          <span className="report-stat">
            <Icon name="clock" size={12} />
            约 {minutes} 分钟
          </span>
          <button type="button" className="btn btn-sm" onClick={copy}>
            <Icon name={copied ? "check" : "copy"} size={13} />
            {copied ? "已复制" : "复制全文"}
          </button>
        </div>
      </header>
      <div className="report-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{source}</ReactMarkdown>
      </div>
    </article>
  );
}
