import { NewsItem } from "@/types";

const SENTIMENT_STYLES = {
  positive: "bg-green-100 text-green-700",
  negative: "bg-red-100 text-red-700",
  neutral:  "bg-gray-100 text-gray-600",
};

export default function NewsCard({ item }: { item: NewsItem }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 flex gap-4">
      {/* Sentiment indicator */}
      <div className="flex-shrink-0 mt-0.5">
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${SENTIMENT_STYLES[item.sentiment]}`}>
          {item.sentiment}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-gray-900 hover:text-brand-600 line-clamp-2 block mb-1"
        >
          {item.title}
        </a>
        {item.summary && (
          <p className="text-xs text-gray-500 line-clamp-2 mb-1">{item.summary}</p>
        )}
        <p className="text-xs text-gray-300">
          {item.source} · {new Date(item.published_at).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
