/** Aviana Creation books, newest first. */
export interface Book {
  title: string;
  blurb: string;
  image: string;
  /** Where to buy. Leave out for a book that isn't out yet. */
  link?: string;
  /** Small label on the cover, such as "New". */
  badge?: string;
  /** Extra link inside Avianaa, such as the activities based on the book. */
  related?: { href: string; label: string };
}

export const BOOKS: Book[] = [
  {
    title: "Aviana and Aviyan's Happy Holidays",
    blurb: "From the last day of school to a brand-new year: a cozy holiday story with 43 pictures to color inside.",
    image: "/images/books/happy-holidays.webp",
    link: "https://www.amazon.com/s?k=Aviana+and+Aviyan%27s+Happy+Holidays+Dr.+SK",
    badge: "New",
  },
  {
    title: "Aviana's Brave Heart Stories",
    blurb: "20 motivational stories for ages 6–10 about courage, kindness, happiness and believing in yourself, with a Brave Heart Corner and sketches to color.",
    image: "/images/books/brave-heart-stories.webp",
    link: "https://www.amazon.com/s?k=Aviana%27s+Brave+Heart+Stories+Dr.+SK",
    badge: "New",
  },
  { title: "Positive Affirmations for Kids", blurb: "A coloring book of kind, brave words to say to yourself every day.", image: "/images/books/positive-affirmations.webp", link: "https://a.co/d/aG3qBjt" },
  { title: "Animal Coloring Book", blurb: "Friendly animals to color, for little artists of every age.", image: "/images/books/animal-coloring.webp", link: "https://a.co/d/5Is1gE4" },
  { title: "A Halloween Night Full of Tricks!", blurb: "A spooky-fun Halloween night story for kids.", image: "/images/books/halloween-night.webp", link: "https://a.co/d/iZwW4aj" },
  {
    title: "Brave, Kind and Strong",
    blurb: "A life skills comic book: 12 stories about big feelings, friends, staying safe and being a leader.",
    image: "/images/books/brave-kind-strong.webp",
    badge: "Coming soon",
    related: { href: "/powers/", label: "Play its lessons in Superpower Academy" },
  },
];

export const YOUTUBE_URL = "https://www.youtube.com/@avianacreation";
