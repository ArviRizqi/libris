export default function Cover({ book, className = "" }) {
  return (
    <div className={`cover ${className}`} data-cat={book.category} style={{ "--cloth": book.color }}>
      {book.coverUrl && !book.coverUrl.includes("gutenberg.org/") ? (
        <img loading="lazy" src={book.coverUrl} alt="" className="size-full object-cover" />
      ) : (
        <>
          <span className="cover-title">{book.title}</span>
          <span className="emblem" />
          <span className="cover-author">{book.author}</span>
        </>
      )}
    </div>
  );
}
