interface Props {
  label: string;
  title: string;
  description?: string;
  align?: 'center' | 'left';
}

export default function SectionHeading({ label, title, description, align = 'center' }: Props) {
  return (
    <div className={`max-w-3xl ${align === 'center' ? 'mx-auto text-center' : 'text-left'}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-700 dark:text-coin-300">
        {label}
      </p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 dark:text-gray-100 sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {description && (
        <p className={`mt-4 max-w-2xl text-base leading-7 text-gray-600 dark:text-gray-300 sm:text-lg ${align === 'center' ? 'mx-auto' : ''}`}>
          {description}
        </p>
      )}
    </div>
  );
}
