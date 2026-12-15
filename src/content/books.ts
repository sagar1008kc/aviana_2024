/** Aviana Creation books, as listed on the original avianaa.com home page. */
export interface Book {
  title: string;
  blurb: string;
  image: string;
  link: string;
}

export const BOOKS: Book[] = [
  { title: "Positive Affirmations for Kids", blurb: "A coloring book of kind, brave words to say to yourself every day.", image: "/images/books/positive-affirmations.webp", link: "https://a.co/d/aG3qBjt" },
  { title: "Animal Coloring Book", blurb: "Friendly animals to color, for little artists of every age.", image: "/images/books/animal-coloring.webp", link: "https://a.co/d/5Is1gE4" },
  { title: "A Halloween Night Full of Tricks!", blurb: "A spooky-fun Halloween night story for kids.", image: "/images/books/halloween-night.webp", link: "https://a.co/d/iZwW4aj" },
];

export const YOUTUBE_URL = "https://www.youtube.com/@avianacreation";
