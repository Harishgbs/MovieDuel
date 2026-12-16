import {
  stripBrackets,
  getCanonicalName,
  areSameActor,
  ALIAS_GROUPS,
  normalizeGuess,
} from '../utils/gameText';

export type MovieIndustry =
  | 'all'
  | 'hollywood'
  | 'kollywood'
  | 'tollywood'
  | 'bollywood'
  | 'mollywood'
  | 'sandalwood';

export interface IndustryInfo {
  id: MovieIndustry;
  label: string;
  languageCode: string | null;
}

export const MOVIE_INDUSTRIES: IndustryInfo[] = [
  { id: 'all', label: 'All Industries', languageCode: null },
  { id: 'hollywood', label: 'Hollywood', languageCode: 'en' },
  { id: 'kollywood', label: 'Kollywood (Tamil)', languageCode: 'ta' },
  { id: 'tollywood', label: 'Tollywood (Telugu)', languageCode: 'te' },
  { id: 'bollywood', label: 'Bollywood (Hindi)', languageCode: 'hi' },
  { id: 'mollywood', label: 'Mollywood (Malayalam)', languageCode: 'ml' },
  { id: 'sandalwood', label: 'Sandalwood (Kannada)', languageCode: 'kn' },
];

export interface MovieSuggestion {
  id: string;
  title: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  posterUrl?: string;
  source: 'tmdb' | 'wikipedia' | 'imdb' | 'catalog';
  hero?: string;
  heroine?: string;
  castPreview?: string;
}

export interface CastOption {
  name: string;
  gender: 'male' | 'female' | 'unknown';
}

export interface ActorSuggestion {
  id: string;
  name: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  source: 'tmdb' | 'wikipedia' | 'catalog';
  subtitle?: string;
}

export interface MovieDetails {
  id: string;
  title: string;
  hero: string;
  heroine: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
  posterUrl?: string;
  cast?: CastOption[];
  hints: { label: string; value: string }[];
}

interface CatalogMovie {
  id: string;
  title: string;
  hero: string;
  heroine: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'>;
  genre: string;
}

const LANGUAGE_TO_INDUSTRY: Record<string, Exclude<MovieIndustry, 'all'>> = {
  en: 'hollywood',
  ta: 'kollywood',
  te: 'tollywood',
  hi: 'bollywood',
  ml: 'mollywood',
  kn: 'sandalwood',
};

const INDUSTRY_TO_LANGUAGE: Record<Exclude<MovieIndustry, 'all'>, string> = {
  hollywood: 'en',
  kollywood: 'ta',
  tollywood: 'te',
  bollywood: 'hi',
  mollywood: 'ml',
  sandalwood: 'kn',
};

const INDUSTRY_KEYWORDS: Record<Exclude<MovieIndustry, 'all'>, string> = {
  hollywood: 'American',
  kollywood: 'Tamil',
  tollywood: 'Telugu',
  bollywood: 'Hindi',
  mollywood: 'Malayalam',
  sandalwood: 'Kannada',
};

const WIKIPEDIA_CATEGORIES: Record<Exclude<MovieIndustry, 'all'>, string[]> = {
  hollywood: [
    'Category:2024_American_films',
    'Category:2023_American_films',
    'Category:2022_American_films',
    'Category:2021_American_films',
    'Category:2020_American_films',
    'Category:2019_American_films',
    'Category:2018_American_films',
    'Category:2017_American_films',
  ],
  kollywood: [
    'Category:2024_Tamil-language_films',
    'Category:2023_Tamil-language_films',
    'Category:2022_Tamil-language_films',
    'Category:2021_Tamil-language_films',
    'Category:2020_Tamil-language_films',
    'Category:2019_Tamil-language_films',
    'Category:2018_Tamil-language_films',
    'Category:2017_Tamil-language_films',
    'Category:2016_Tamil-language_films',
    'Category:2015_Tamil-language_films',
  ],
  tollywood: [
    'Category:2024_Telugu-language_films',
    'Category:2023_Telugu-language_films',
    'Category:2022_Telugu-language_films',
    'Category:2021_Telugu-language_films',
    'Category:2020_Telugu-language_films',
    'Category:2019_Telugu-language_films',
    'Category:2018_Telugu-language_films',
    'Category:2017_Telugu-language_films',
    'Category:2016_Telugu-language_films',
    'Category:2015_Telugu-language_films',
  ],
  bollywood: [
    'Category:2024_Hindi-language_films',
    'Category:2023_Hindi-language_films',
    'Category:2022_Hindi-language_films',
    'Category:2021_Hindi-language_films',
    'Category:2020_Hindi-language_films',
    'Category:2019_Hindi-language_films',
    'Category:2018_Hindi-language_films',
    'Category:2017_Hindi-language_films',
    'Category:2016_Hindi-language_films',
    'Category:2015_Hindi-language_films',
  ],
  mollywood: [
    'Category:2024_Malayalam-language_films',
    'Category:2023_Malayalam-language_films',
    'Category:2022_Malayalam-language_films',
    'Category:2021_Malayalam-language_films',
    'Category:2020_Malayalam-language_films',
    'Category:2019_Malayalam-language_films',
    'Category:2018_Malayalam-language_films',
    'Category:2017_Malayalam-language_films',
  ],
  sandalwood: [
    'Category:2024_Kannada-language_films',
    'Category:2023_Kannada-language_films',
    'Category:2022_Kannada-language_films',
    'Category:2021_Kannada-language_films',
    'Category:2020_Kannada-language_films',
    'Category:2019_Kannada-language_films',
    'Category:2018_Kannada-language_films',
    'Category:2017_Kannada-language_films',
  ],
};

const CURATED_CATALOG: CatalogMovie[] = [
  // Hollywood (20)
  { id: 'cat-hol-1', title: 'Inception', hero: 'Leonardo DiCaprio', heroine: 'Elliot Page', year: '2010', industry: 'hollywood', genre: 'Sci-Fi' },
  { id: 'cat-hol-2', title: 'Titanic', hero: 'Leonardo DiCaprio', heroine: 'Kate Winslet', year: '1997', industry: 'hollywood', genre: 'Romance' },
  { id: 'cat-hol-3', title: 'The Matrix', hero: 'Keanu Reeves', heroine: 'Carrie-Anne Moss', year: '1999', industry: 'hollywood', genre: 'Sci-Fi' },
  { id: 'cat-hol-4', title: 'Interstellar', hero: 'Matthew McConaughey', heroine: 'Anne Hathaway', year: '2014', industry: 'hollywood', genre: 'Sci-Fi' },
  { id: 'cat-hol-5', title: 'La La Land', hero: 'Ryan Gosling', heroine: 'Emma Stone', year: '2016', industry: 'hollywood', genre: 'Musical' },
  { id: 'cat-hol-6', title: 'Spider-Man', hero: 'Tobey Maguire', heroine: 'Kirsten Dunst', year: '2002', industry: 'hollywood', genre: 'Action' },
  { id: 'cat-hol-7', title: 'Iron Man', hero: 'Robert Downey Jr.', heroine: 'Gwyneth Paltrow', year: '2008', industry: 'hollywood', genre: 'Action' },
  { id: 'cat-hol-8', title: 'The Notebook', hero: 'Ryan Gosling', heroine: 'Rachel McAdams', year: '2004', industry: 'hollywood', genre: 'Romance' },
  { id: 'cat-hol-9', title: 'Top Gun Maverick', hero: 'Tom Cruise', heroine: 'Jennifer Connelly', year: '2022', industry: 'hollywood', genre: 'Action' },
  { id: 'cat-hol-10', title: 'Avatar', hero: 'Sam Worthington', heroine: 'Zoe Saldana', year: '2009', industry: 'hollywood', genre: 'Sci-Fi' },
  { id: 'cat-hol-11', title: 'Barbie', hero: 'Ryan Gosling', heroine: 'Margot Robbie', year: '2023', industry: 'hollywood', genre: 'Comedy' },
  { id: 'cat-hol-12', title: 'Oppenheimer', hero: 'Cillian Murphy', heroine: 'Emily Blunt', year: '2023', industry: 'hollywood', genre: 'Biography' },
  { id: 'cat-hol-13', title: 'Dune', hero: 'Timothee Chalamet', heroine: 'Zendaya', year: '2021', industry: 'hollywood', genre: 'Sci-Fi' },
  { id: 'cat-hol-14', title: 'Deadpool', hero: 'Ryan Reynolds', heroine: 'Morena Baccarin', year: '2016', industry: 'hollywood', genre: 'Action Comedy' },
  { id: 'cat-hol-15', title: 'Pretty Woman', hero: 'Richard Gere', heroine: 'Julia Roberts', year: '1990', industry: 'hollywood', genre: 'Rom-Com' },
  { id: 'cat-hol-16', title: 'The Dark Knight', hero: 'Christian Bale', heroine: 'Maggie Gyllenhaal', year: '2008', industry: 'hollywood', genre: 'Action' },
  { id: 'cat-hol-17', title: 'Speed', hero: 'Keanu Reeves', heroine: 'Sandra Bullock', year: '1994', industry: 'hollywood', genre: 'Thriller' },
  { id: 'cat-hol-18', title: 'John Wick', hero: 'Keanu Reeves', heroine: 'Bridget Moynahan', year: '2014', industry: 'hollywood', genre: 'Action' },
  { id: 'cat-hol-19', title: 'Gravity', hero: 'George Clooney', heroine: 'Sandra Bullock', year: '2013', industry: 'hollywood', genre: 'Sci-Fi' },
  { id: 'cat-hol-20', title: 'Twilight', hero: 'Robert Pattinson', heroine: 'Kristen Stewart', year: '2008', industry: 'hollywood', genre: 'Fantasy Romance' },

  // Kollywood (Tamil) (20)
  { id: 'cat-kol-1', title: 'Vikram', hero: 'Kamal Haasan', heroine: 'Gayathrie', year: '2022', industry: 'kollywood', genre: 'Action' },
  { id: 'cat-kol-2', title: 'Leo', hero: 'Vijay', heroine: 'Trisha Krishnan', year: '2023', industry: 'kollywood', genre: 'Action' },
  { id: 'cat-kol-3', title: 'Enthiran', hero: 'Rajinikanth', heroine: 'Aishwarya Rai', year: '2010', industry: 'kollywood', genre: 'Sci-Fi' },
  { id: 'cat-kol-4', title: 'Soorarai Pottru', hero: 'Suriya', heroine: 'Aparna Balamurali', year: '2020', industry: 'kollywood', genre: 'Drama' },
  { id: 'cat-kol-5', title: '96', hero: 'Vijay Sethupathi', heroine: 'Trisha Krishnan', year: '2018', industry: 'kollywood', genre: 'Romance' },
  { id: 'cat-kol-6', title: 'Ghilli', hero: 'Vijay', heroine: 'Trisha Krishnan', year: '2004', industry: 'kollywood', genre: 'Action' },
  { id: 'cat-kol-7', title: 'Vinnaithaandi Varuvaayaa', hero: 'Silambarasan', heroine: 'Trisha Krishnan', year: '2010', industry: 'kollywood', genre: 'Romance' },
  { id: 'cat-kol-8', title: 'Amaran', hero: 'Sivakarthikeyan', heroine: 'Sai Pallavi', year: '2024', industry: 'kollywood', genre: 'Biography' },
  { id: 'cat-kol-9', title: 'Master', hero: 'Vijay', heroine: 'Malavika Mohanan', year: '2021', industry: 'kollywood', genre: 'Action' },
  { id: 'cat-kol-10', title: 'Anniyan', hero: 'Vikram', heroine: 'Sadha', year: '2005', industry: 'kollywood', genre: 'Thriller' },
  { id: 'cat-kol-11', title: 'Sivaji', hero: 'Rajinikanth', heroine: 'Shriya Saran', year: '2007', industry: 'kollywood', genre: 'Action' },
  { id: 'cat-kol-12', title: 'Thuppakki', hero: 'Vijay', heroine: 'Kajal Aggarwal', year: '2012', industry: 'kollywood', genre: 'Action Thriller' },
  { id: 'cat-kol-13', title: 'Mankatha', hero: 'Ajith Kumar', heroine: 'Trisha Krishnan', year: '2011', industry: 'kollywood', genre: 'Action Thriller' },
  { id: 'cat-kol-14', title: 'Alaipayuthey', hero: 'Madhavan', heroine: 'Shalini', year: '2000', industry: 'kollywood', genre: 'Romance' },
  { id: 'cat-kol-15', title: 'Minnale', hero: 'Madhavan', heroine: 'Reema Sen', year: '2001', industry: 'kollywood', genre: 'Romance' },
  { id: 'cat-kol-16', title: 'Jailer', hero: 'Rajinikanth', heroine: 'Ramya Krishnan', year: '2023', industry: 'kollywood', genre: 'Action' },
  { id: 'cat-kol-17', title: 'Remo', hero: 'Sivakarthikeyan', heroine: 'Keerthy Suresh', year: '2016', industry: 'kollywood', genre: 'Rom-Com' },
  { id: 'cat-kol-18', title: 'Vaaranam Aayiram', hero: 'Suriya', heroine: 'Sameera Reddy', year: '2008', industry: 'kollywood', genre: 'Drama' },
  { id: 'cat-kol-19', title: 'Asuran', hero: 'Dhanush', heroine: 'Manju Warrier', year: '2019', industry: 'kollywood', genre: 'Action Drama' },
  { id: 'cat-kol-20', title: 'Theri', hero: 'Vijay', heroine: 'Samantha Ruth Prabhu', year: '2016', industry: 'kollywood', genre: 'Action' },

  // Tollywood (Telugu) (20)
  { id: 'cat-tol-1', title: 'Baahubali: The Beginning', hero: 'Prabhas', heroine: 'Tamannaah Bhatia', year: '2015', industry: 'tollywood', genre: 'Epic' },
  { id: 'cat-tol-2', title: 'Baahubali 2: The Conclusion', hero: 'Prabhas', heroine: 'Anushka Shetty', year: '2017', industry: 'tollywood', genre: 'Epic' },
  { id: 'cat-tol-3', title: 'RRR', hero: 'N. T. Rama Rao Jr.', heroine: 'Alia Bhatt', year: '2022', industry: 'tollywood', genre: 'Action' },
  { id: 'cat-tol-4', title: 'Pushpa: The Rise', hero: 'Allu Arjun', heroine: 'Rashmika Mandanna', year: '2021', industry: 'tollywood', genre: 'Action' },
  { id: 'cat-tol-5', title: 'Magadheera', hero: 'Ram Charan', heroine: 'Kajal Aggarwal', year: '2009', industry: 'tollywood', genre: 'Fantasy' },
  { id: 'cat-tol-6', title: 'Arjun Reddy', hero: 'Vijay Deverakonda', heroine: 'Shalini Pandey', year: '2017', industry: 'tollywood', genre: 'Drama' },
  { id: 'cat-tol-7', title: 'Ala Vaikunthapurramuloo', hero: 'Allu Arjun', heroine: 'Pooja Hegde', year: '2020', industry: 'tollywood', genre: 'Family' },
  { id: 'cat-tol-8', title: 'Eega', hero: 'Nani', heroine: 'Samantha Ruth Prabhu', year: '2012', industry: 'tollywood', genre: 'Fantasy' },
  { id: 'cat-tol-9', title: 'Kalki 2898 AD', hero: 'Prabhas', heroine: 'Deepika Padukone', year: '2024', industry: 'tollywood', genre: 'Sci-Fi' },
  { id: 'cat-tol-10', title: 'Sita Ramam', hero: 'Dulquer Salmaan', heroine: 'Mrunal Thakur', year: '2022', industry: 'tollywood', genre: 'Romance' },
  { id: 'cat-tol-11', title: 'Pokiri', hero: 'Mahesh Babu', heroine: 'Ileana D Cruz', year: '2006', industry: 'tollywood', genre: 'Action' },
  { id: 'cat-tol-12', title: 'Rangasthalam', hero: 'Ram Charan', heroine: 'Samantha Ruth Prabhu', year: '2018', industry: 'tollywood', genre: 'Period Drama' },
  { id: 'cat-tol-13', title: 'Geetha Govindam', hero: 'Vijay Deverakonda', heroine: 'Rashmika Mandanna', year: '2018', industry: 'tollywood', genre: 'Rom-Com' },
  { id: 'cat-tol-14', title: 'Athadu', hero: 'Mahesh Babu', heroine: 'Trisha Krishnan', year: '2005', industry: 'tollywood', genre: 'Action Thriller' },
  { id: 'cat-tol-15', title: 'Mirchi', hero: 'Prabhas', heroine: 'Anushka Shetty', year: '2013', industry: 'tollywood', genre: 'Action Drama' },
  { id: 'cat-tol-16', title: 'Fidaa', hero: 'Varun Tej', heroine: 'Sai Pallavi', year: '2017', industry: 'tollywood', genre: 'Romance' },
  { id: 'cat-tol-17', title: 'Devara', hero: 'N. T. Rama Rao Jr.', heroine: 'Janhvi Kapoor', year: '2024', industry: 'tollywood', genre: 'Action' },
  { id: 'cat-tol-18', title: 'Hi Nanna', hero: 'Nani', heroine: 'Mrunal Thakur', year: '2023', industry: 'tollywood', genre: 'Drama' },
  { id: 'cat-tol-19', title: 'Hanu-Man', hero: 'Teja Sajja', heroine: 'Amritha Aiyer', year: '2024', industry: 'tollywood', genre: 'Superhero' },
  { id: 'cat-tol-20', title: 'Bommarillu', hero: 'Siddharth', heroine: 'Genelia D Souza', year: '2006', industry: 'tollywood', genre: 'Rom-Com' },

  // Bollywood (Hindi) (20)
  { id: 'cat-bol-1', title: '3 Idiots', hero: 'Aamir Khan', heroine: 'Kareena Kapoor', year: '2009', industry: 'bollywood', genre: 'Comedy' },
  { id: 'cat-bol-2', title: 'Dilwale Dulhania Le Jayenge', hero: 'Shah Rukh Khan', heroine: 'Kajol', year: '1995', industry: 'bollywood', genre: 'Romance' },
  { id: 'cat-bol-3', title: 'Dangal', hero: 'Aamir Khan', heroine: 'Fatima Sana Shaikh', year: '2016', industry: 'bollywood', genre: 'Sports' },
  { id: 'cat-bol-4', title: 'Pathaan', hero: 'Shah Rukh Khan', heroine: 'Deepika Padukone', year: '2023', industry: 'bollywood', genre: 'Action' },
  { id: 'cat-bol-5', title: 'Jawan', hero: 'Shah Rukh Khan', heroine: 'Nayanthara', year: '2023', industry: 'bollywood', genre: 'Action' },
  { id: 'cat-bol-6', title: 'Yeh Jawaani Hai Deewani', hero: 'Ranbir Kapoor', heroine: 'Deepika Padukone', year: '2013', industry: 'bollywood', genre: 'Romance' },
  { id: 'cat-bol-7', title: 'Bajrangi Bhaijaan', hero: 'Salman Khan', heroine: 'Kareena Kapoor', year: '2015', industry: 'bollywood', genre: 'Drama' },
  { id: 'cat-bol-8', title: 'Sholay', hero: 'Amitabh Bachchan', heroine: 'Hema Malini', year: '1975', industry: 'bollywood', genre: 'Action' },
  { id: 'cat-bol-9', title: 'Animal', hero: 'Ranbir Kapoor', heroine: 'Rashmika Mandanna', year: '2023', industry: 'bollywood', genre: 'Action' },
  { id: 'cat-bol-10', title: 'Stree', hero: 'Rajkummar Rao', heroine: 'Shraddha Kapoor', year: '2018', industry: 'bollywood', genre: 'Horror Comedy' },
  { id: 'cat-bol-11', title: 'Chennai Express', hero: 'Shah Rukh Khan', heroine: 'Deepika Padukone', year: '2013', industry: 'bollywood', genre: 'Action Comedy' },
  { id: 'cat-bol-12', title: 'Jab We Met', hero: 'Shahid Kapoor', heroine: 'Kareena Kapoor', year: '2007', industry: 'bollywood', genre: 'Rom-Com' },
  { id: 'cat-bol-13', title: 'PK', hero: 'Aamir Khan', heroine: 'Anushka Sharma', year: '2014', industry: 'bollywood', genre: 'Comedy Drama' },
  { id: 'cat-bol-14', title: 'Sultan', hero: 'Salman Khan', heroine: 'Anushka Sharma', year: '2016', industry: 'bollywood', genre: 'Sports' },
  { id: 'cat-bol-15', title: 'War', hero: 'Hrithik Roshan', heroine: 'Vaani Kapoor', year: '2019', industry: 'bollywood', genre: 'Action' },
  { id: 'cat-bol-16', title: 'Brahmastra', hero: 'Ranbir Kapoor', heroine: 'Alia Bhatt', year: '2022', industry: 'bollywood', genre: 'Fantasy' },
  { id: 'cat-bol-17', title: 'Lagaan', hero: 'Aamir Khan', heroine: 'Gracy Singh', year: '2001', industry: 'bollywood', genre: 'Sports Drama' },
  { id: 'cat-bol-18', title: 'Kabir Singh', hero: 'Shahid Kapoor', heroine: 'Kiara Advani', year: '2019', industry: 'bollywood', genre: 'Romance' },
  { id: 'cat-bol-19', title: 'Aashiqui 2', hero: 'Aditya Roy Kapur', heroine: 'Shraddha Kapoor', year: '2013', industry: 'bollywood', genre: 'Musical Romance' },
  { id: 'cat-bol-20', title: 'Zindagi Na Milegi Dobara', hero: 'Hrithik Roshan', heroine: 'Katrina Kaif', year: '2011', industry: 'bollywood', genre: 'Road Trip' },

  // Mollywood (Malayalam) (15)
  { id: 'cat-mol-1', title: 'Drishyam', hero: 'Mohanlal', heroine: 'Meena', year: '2013', industry: 'mollywood', genre: 'Thriller' },
  { id: 'cat-mol-2', title: 'Premam', hero: 'Nivin Pauly', heroine: 'Sai Pallavi', year: '2015', industry: 'mollywood', genre: 'Romance' },
  { id: 'cat-mol-3', title: 'Bangalore Days', hero: 'Dulquer Salmaan', heroine: 'Nazriya Nazim', year: '2014', industry: 'mollywood', genre: 'Drama' },
  { id: 'cat-mol-4', title: 'Minnal Murali', hero: 'Tovino Thomas', heroine: 'Femina George', year: '2021', industry: 'mollywood', genre: 'Superhero' },
  { id: 'cat-mol-5', title: 'Aavesham', hero: 'Fahadh Faasil', heroine: 'Pooja Mohanraj', year: '2024', industry: 'mollywood', genre: 'Action Comedy' },
  { id: 'cat-mol-6', title: 'Premalu', hero: 'Naslen', heroine: 'Mamitha Baiju', year: '2024', industry: 'mollywood', genre: 'Rom-Com' },
  { id: 'cat-mol-7', title: 'Charlie', hero: 'Dulquer Salmaan', heroine: 'Parvathy Thiruvothu', year: '2015', industry: 'mollywood', genre: 'Drama' },
  { id: 'cat-mol-8', title: 'Lucifer', hero: 'Mohanlal', heroine: 'Manju Warrier', year: '2019', industry: 'mollywood', genre: 'Political Thriller' },
  { id: 'cat-mol-9', title: 'Kumbalangi Nights', hero: 'Fahadh Faasil', heroine: 'Anna Ben', year: '2019', industry: 'mollywood', genre: 'Drama' },
  { id: 'cat-mol-10', title: 'Ustad Hotel', hero: 'Dulquer Salmaan', heroine: 'Nithya Menen', year: '2012', industry: 'mollywood', genre: 'Drama' },
  { id: 'cat-mol-11', title: 'Ohm Shanthi Oshaana', hero: 'Nivin Pauly', heroine: 'Nazriya Nazim', year: '2014', industry: 'mollywood', genre: 'Rom-Com' },
  { id: 'cat-mol-12', title: 'Thattathin Marayathu', hero: 'Nivin Pauly', heroine: 'Isha Talwar', year: '2012', industry: 'mollywood', genre: 'Romance' },
  { id: 'cat-mol-13', title: '2018', hero: 'Tovino Thomas', heroine: 'Aparna Balamurali', year: '2023', industry: 'mollywood', genre: 'Survival Drama' },
  { id: 'cat-mol-14', title: 'Hridayam', hero: 'Pranav Mohanlal', heroine: 'Kalyani Priyadarshan', year: '2022', industry: 'mollywood', genre: 'Coming-of-Age' },
  { id: 'cat-mol-15', title: 'Pulimurugan', hero: 'Mohanlal', heroine: 'Kamalinee Mukherjee', year: '2016', industry: 'mollywood', genre: 'Action' },

  // Sandalwood (Kannada) (14)
  { id: 'cat-san-1', title: 'K.G.F: Chapter 1', hero: 'Yash', heroine: 'Srinidhi Shetty', year: '2018', industry: 'sandalwood', genre: 'Action' },
  { id: 'cat-san-2', title: 'K.G.F: Chapter 2', hero: 'Yash', heroine: 'Srinidhi Shetty', year: '2022', industry: 'sandalwood', genre: 'Action' },
  { id: 'cat-san-3', title: 'Kantara', hero: 'Rishab Shetty', heroine: 'Sapthami Gowda', year: '2022', industry: 'sandalwood', genre: 'Folklore Thriller' },
  { id: 'cat-san-4', title: 'Kirik Party', hero: 'Rakshit Shetty', heroine: 'Rashmika Mandanna', year: '2016', industry: 'sandalwood', genre: 'Campus Comedy' },
  { id: 'cat-san-5', title: '777 Charlie', hero: 'Rakshit Shetty', heroine: 'Sangeetha Sringeri', year: '2022', industry: 'sandalwood', genre: 'Adventure' },
  { id: 'cat-san-6', title: 'Mungaru Male', hero: 'Ganesh', heroine: 'Pooja Gandhi', year: '2006', industry: 'sandalwood', genre: 'Romance' },
  { id: 'cat-san-7', title: 'Googly', hero: 'Yash', heroine: 'Kriti Kharbanda', year: '2013', industry: 'sandalwood', genre: 'Rom-Com' },
  { id: 'cat-san-8', title: 'Raajakumara', hero: 'Puneeth Rajkumar', heroine: 'Priya Anand', year: '2017', industry: 'sandalwood', genre: 'Family Drama' },
  { id: 'cat-san-9', title: 'Mr. and Mrs. Ramachari', hero: 'Yash', heroine: 'Radhika Pandit', year: '2014', industry: 'sandalwood', genre: 'Romance' },
  { id: 'cat-san-10', title: 'Vikrant Rona', hero: 'Sudeep', heroine: 'Jacqueline Fernandez', year: '2022', industry: 'sandalwood', genre: 'Mystery Thriller' },
  { id: 'cat-san-11', title: 'Sapta Sagaradaache Ello', hero: 'Rakshit Shetty', heroine: 'Rukmini Vasanth', year: '2023', industry: 'sandalwood', genre: 'Romance Drama' },
  { id: 'cat-san-12', title: 'Ugramm', hero: 'Sriimurali', heroine: 'Hariprriya', year: '2014', industry: 'sandalwood', genre: 'Action' },
  { id: 'cat-san-13', title: 'Dia', hero: 'Dheekshith Shetty', heroine: 'Kushee Ravi', year: '2020', industry: 'sandalwood', genre: 'Romance' },
  { id: 'cat-san-14', title: 'Love Mocktail', hero: 'Darling Krishna', heroine: 'Milana Nagaraj', year: '2020', industry: 'sandalwood', genre: 'Romance' },
];

const TMDB_BASE = 'https://api.themoviedb.org/3';
const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const IMDB_SUGGEST_BASE = 'https://v3.sg.media-imdb.com/suggestion';
const USER_AGENT = 'MovieDuelApp/1.0 (https://movie-duel-jet.vercel.app)';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<MovieSuggestion[]>>();
const actorSearchCache = new Map<string, CacheEntry<ActorSuggestion[]>>();
const actorMoviesCache = new Map<string, CacheEntry<MovieSuggestion[]>>();
const detailsCache = new Map<string, CacheEntry<MovieDetails>>();
const categoryPoolCache = new Map<string, CacheEntry<string[]>>();
const posterCache = new Map<string, CacheEntry<string>>();

function getCached<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number) {
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function getTmdbKey(): string | null {
  const key = process.env.TMDB_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

function normalizeIndustry(industry?: string): MovieIndustry {
  const valid = MOVIE_INDUSTRIES.find((i) => i.id === industry);
  return valid ? valid.id : 'all';
}

function industryLabel(industry: Exclude<MovieIndustry, 'all'> | 'other'): string {
  const found = MOVIE_INDUSTRIES.find((i) => i.id === industry);
  return found ? found.label : 'Cinema';
}

async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...headers,
    },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

// --- TMDB (Optional Free API Key) ---
interface TmdbMovieResult {
  id: number;
  title: string;
  release_date?: string;
  original_language?: string;
  poster_path?: string | null;
}

interface TmdbCastMember {
  name: string;
  gender: number;
  order: number;
}

function maskPlotClue(
  rawText: string,
  title: string,
  hero: string,
  heroine: string
): string {
  if (!rawText) return '';
  let text = rawText.replace(/\s+/g, ' ').trim();
  const terms = [title, hero, heroine]
    .flatMap((t) => [t, ...t.split(' ').filter((w) => w.length >= 4)])
    .filter((t) => t && t.length >= 3);

  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '[***]');
  }

  return text.length > 160 ? text.slice(0, 157) + '...' : text;
}

interface TmdbMovieDetailResponse {
  id: number;
  title: string;
  release_date?: string;
  original_language?: string;
  poster_path?: string | null;
  overview?: string;
  genres?: { name: string }[];
  credits?: {
    cast?: TmdbCastMember[];
    crew?: { name: string; job: string }[];
  };
}

function extractTmdbHeroAndHeroine(cast: TmdbCastMember[]): {
  hero: string;
  heroine: string;
  castOptions: CastOption[];
} {
  const sorted = [...cast].sort((a, b) => a.order - b.order);
  const maleLead = sorted.find((c) => c.gender === 2) || sorted[0];
  const femaleLead =
    sorted.find((c) => c.gender === 1 && c.name !== maleLead?.name) ||
    sorted.find((c) => c.name !== maleLead?.name);

  const castOptions: CastOption[] = sorted.slice(0, 8).map((c) => ({
    name: getCanonicalName(c.name),
    gender: c.gender === 2 ? 'male' : c.gender === 1 ? 'female' : 'unknown',
  }));

  return {
    hero: getCanonicalName(maleLead?.name || ''),
    heroine: getCanonicalName(femaleLead?.name || ''),
    castOptions,
  };
}

async function searchTmdb(
  query: string,
  industry: MovieIndustry,
  apiKey: string
): Promise<MovieSuggestion[]> {
  const url = `${TMDB_BASE}/search/movie?api_key=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(query)}&include_adult=false&page=1`;
  const data = await fetchJson<{ results: TmdbMovieResult[] }>(url);
  const targetLang = industry !== 'all' ? INDUSTRY_TO_LANGUAGE[industry] : null;

  return (data.results || [])
    .filter((m) => (targetLang ? m.original_language === targetLang : true))
    .slice(0, 8)
    .map((m) => ({
      id: `tmdb:${m.id}`,
      title: stripBrackets(m.title),
      year: m.release_date ? m.release_date.slice(0, 4) : '',
      industry: (m.original_language && LANGUAGE_TO_INDUSTRY[m.original_language]) || 'other',
      posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w92${m.poster_path}` : undefined,
      source: 'tmdb',
    }));
}

async function getTmdbDetails(tmdbId: string, apiKey: string): Promise<MovieDetails> {
  const url = `${TMDB_BASE}/movie/${encodeURIComponent(tmdbId)}?api_key=${encodeURIComponent(apiKey)}&append_to_response=credits`;
  const data = await fetchJson<TmdbMovieDetailResponse>(url);
  const cast = data.credits?.cast || [];
  const { hero, heroine, castOptions } = extractTmdbHeroAndHeroine(cast);
  const ind = (data.original_language && LANGUAGE_TO_INDUSTRY[data.original_language]) || 'other';
  const year = data.release_date ? data.release_date.slice(0, 4) : '';
  const director = stripBrackets(data.credits?.crew?.find((c) => c.job === 'Director')?.name || '');
  const cleanTitle = stripBrackets(data.title);

  const hints: { label: string; value: string }[] = [{ label: 'Industry', value: industryLabel(ind) }];
  if (year) hints.push({ label: 'Release Year', value: year });
  if (director) hints.push({ label: 'Director', value: director });
  if (data.genres && data.genres.length > 0) {
    hints.push({ label: 'Genre', value: data.genres.slice(0, 2).map((g) => g.name).join(', ') });
  }
  if (data.overview) {
    hints.push({ label: 'Plot Clue', value: maskPlotClue(data.overview, cleanTitle, hero, heroine) });
  }

  return {
    id: `tmdb:${data.id}`,
    title: cleanTitle,
    hero,
    heroine,
    year,
    industry: ind,
    posterUrl: data.poster_path ? `https://image.tmdb.org/t/p/w342${data.poster_path}` : undefined,
    cast: castOptions,
    hints,
  };
}

// --- Wikipedia + IMDb Suggest (100% Free, Zero API Key) ---
interface WikipediaSearchPage {
  title: string;
  index?: number;
  extract?: string;
  thumbnail?: { source?: string };
}

interface WikipediaQueryResponse {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: Record<
      string,
      WikipediaSearchPage & {
        revisions?: { '*': string }[];
      }
    >;
    categorymembers?: { title: string }[];
  };
}

function compactImdbPoster(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/\._V1_.*\.jpg$/i, '._V1_UX240_.jpg');
}

async function fetchBatchWikiPosters(pageTitles: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const pending: string[] = [];

  for (const rawTitle of pageTitles) {
    const title = rawTitle.trim();
    if (!title) continue;
    const cached = getCached(posterCache, `wiki:${title.toLowerCase()}`);
    if (cached !== null) {
      if (cached) result.set(title, cached);
    } else if (!pending.includes(title)) {
      pending.push(title);
    }
  }

  for (let i = 0; i < pending.length; i += 40) {
    const chunk = pending.slice(i, i + 40);
    try {
      const url = `${WIKIPEDIA_API}?action=query&titles=${encodeURIComponent(chunk.join('|'))}&prop=pageimages&piprop=thumbnail&pithumbsize=240&pilicense=any&redirects=1&format=json`;
      const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });

      const normMap = new Map<string, string>();
      for (const n of data.query?.normalized || []) normMap.set(n.from, n.to);
      const redirMap = new Map<string, string>();
      for (const r of data.query?.redirects || []) redirMap.set(r.from, r.to);

      const pageThumbs = new Map<string, string>();
      for (const p of Object.values(data.query?.pages || {})) {
        if (p.title && p.thumbnail?.source) {
          pageThumbs.set(p.title, p.thumbnail.source);
        }
      }

      for (const orig of chunk) {
        const afterNorm = normMap.get(orig) || orig;
        const afterRedir = redirMap.get(afterNorm) || afterNorm;
        const thumb = pageThumbs.get(afterRedir) || pageThumbs.get(afterNorm) || pageThumbs.get(orig) || '';
        setCached(posterCache, `wiki:${orig.toLowerCase()}`, thumb, 24 * 60 * 60 * 1000);
        if (thumb) result.set(orig, thumb);
      }
    } catch {
      // ignore batch errors so search results still return quickly
    }
  }

  return result;
}

export async function resolvePosterForTitle(
  title: string,
  year: string = '',
  rawIndustry?: string
): Promise<string | undefined> {
  const industry = normalizeIndustry(rawIndustry);
  const cleanTitle = stripBrackets(title);
  if (!cleanTitle) return undefined;
  const cacheKey = `title:${cleanTitle.toLowerCase()}:${year}:${industry}`;
  const cached = getCached(posterCache, cacheKey);
  if (cached !== null) return cached || undefined;

  let resolved = '';
  try {
    const wikiHits = await searchWikipediaMovies(`${cleanTitle}${year ? ` ${year}` : ''}`, industry);
    const normTarget = cleanTitle.toLowerCase();
    const bestWiki =
      wikiHits.find((w) => w.posterUrl && w.title.toLowerCase() === normTarget && (!year || w.year === year)) ||
      wikiHits.find((w) => w.posterUrl && w.title.toLowerCase() === normTarget) ||
      wikiHits.find((w) => w.posterUrl && w.title.toLowerCase().includes(normTarget));
    if (bestWiki?.posterUrl) resolved = bestWiki.posterUrl;
  } catch {
    // fallback to imdb
  }

  if (!resolved) {
    try {
      const imdbHits = await searchImdbMovies(cleanTitle);
      const normTarget = cleanTitle.toLowerCase();
      const bestImdb =
        imdbHits.find((m) => m.posterUrl && m.title.toLowerCase() === normTarget && (!year || m.year === year)) ||
        imdbHits.find((m) => m.posterUrl && m.title.toLowerCase() === normTarget);
      if (bestImdb?.posterUrl) resolved = bestImdb.posterUrl;
    } catch {
      // ignore
    }
  }

  setCached(posterCache, cacheKey, resolved, 24 * 60 * 60 * 1000);
  return resolved || undefined;
}

async function enrichSearchPosters(items: MovieSuggestion[]): Promise<void> {
  const wikiMissing = items
    .filter((item) => !item.posterUrl && item.id.startsWith('wiki:'))
    .map((item) => item.id.slice(5));

  if (wikiMissing.length > 0) {
    const batchMap = await fetchBatchWikiPosters(wikiMissing);
    for (const item of items) {
      if (!item.posterUrl && item.id.startsWith('wiki:')) {
        const hit = batchMap.get(item.id.slice(5));
        if (hit) item.posterUrl = hit;
      }
    }
  }

  const remaining = items.filter((item) => !item.posterUrl).slice(0, 8);
  if (remaining.length === 0) return;

  await Promise.allSettled(
    remaining.map(async (item) => {
      const poster = await resolvePosterForTitle(
        item.title,
        item.year,
        item.industry === 'other' ? 'all' : item.industry
      );
      if (poster) item.posterUrl = poster;
    })
  );
}

function cleanWikiFilmTitle(title: string): string {
  return stripBrackets(title);
}

function detectIndustryFromText(text: string): Exclude<MovieIndustry, 'all'> | 'other' {
  const lower = text.toLowerCase();
  if (/\btamil\b/.test(lower)) return 'kollywood';
  if (/\btelugu\b/.test(lower)) return 'tollywood';
  if (/\bhindi\b/.test(lower) || lower.includes('bollywood')) return 'bollywood';
  if (/\bmalayalam\b/.test(lower)) return 'mollywood';
  if (/\bkannada\b/.test(lower)) return 'sandalwood';
  if (
    lower.includes('american') ||
    lower.includes('british') ||
    lower.includes('english-language') ||
    lower.includes('hollywood')
  ) {
    return 'hollywood';
  }
  return 'other';
}

function extractYearFromText(text: string): string {
  const m = text.match(/\b(19\d{2}|20\d{2})\b/);
  return m ? m[1] : '';
}

async function searchWikipediaMovies(
  query: string,
  industry: MovieIndustry
): Promise<MovieSuggestion[]> {
  const indWord = industry !== 'all' ? ` ${INDUSTRY_KEYWORDS[industry]}` : '';
  const gsrsearch = `${query}${indWord} film`;
  const url = `${WIKIPEDIA_API}?action=query&generator=search&gsrsearch=${encodeURIComponent(gsrsearch)}&gsrlimit=10&prop=extracts|pageimages&exintro=1&explaintext=1&exsentences=1&piprop=thumbnail&pithumbsize=240&pilicense=any&format=json`;
  const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });

  const pages = Object.values(data.query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );

  const suggestions: MovieSuggestion[] = [];
  for (const p of pages) {
    const extract = p.extract || '';
    const lowerExtract = extract.toLowerCase();
    const lowerTitle = p.title.toLowerCase();
    const isBio =
      /\b(is|was)\s+(an?|the)\s+[^.]*\b(actor|actress|filmmaker|film director|film producer|screenwriter|cinematographer|playback singer|composer)\b/.test(
        lowerExtract
      ) && !lowerTitle.includes('film)');
    const isFilm =
      (lowerExtract.includes(' film') || lowerTitle.includes('film)')) &&
      !isBio &&
      !lowerExtract.includes('soundtrack album') &&
      !lowerExtract.includes('discography') &&
      !lowerTitle.includes('filmography') &&
      !lowerTitle.includes('discography') &&
      !lowerTitle.startsWith('list of ');

    if (!isFilm) continue;

    const detectedInd = detectIndustryFromText(`${p.title} ${extract}`);
    if (industry !== 'all' && detectedInd !== 'other' && detectedInd !== industry) {
      continue;
    }

    suggestions.push({
      id: `wiki:${p.title}`,
      title: cleanWikiFilmTitle(p.title),
      year: extractYearFromText(`${p.title} ${extract}`),
      industry: detectedInd !== 'other' ? detectedInd : industry !== 'all' ? industry : 'other',
      posterUrl: p.thumbnail?.source,
      source: 'wikipedia',
    });
  }

  return suggestions.slice(0, 8);
}

interface ImdbSuggestItem {
  id: string;
  l?: string;
  q?: string;
  qid?: string;
  y?: number;
  s?: string;
  i?: { imageUrl?: string };
}

async function searchImdbMovies(query: string): Promise<MovieSuggestion[]> {
  const clean = query.trim().toLowerCase();
  const firstChar = clean.replace(/[^a-z0-9]/g, '')[0] || 'x';
  const url = `${IMDB_SUGGEST_BASE}/${firstChar}/${encodeURIComponent(clean)}.json`;
  const data = await fetchJson<{ d?: ImdbSuggestItem[] }>(url, { 'User-Agent': USER_AGENT });

  return (data.d || [])
    .filter((item) => item.id?.startsWith('tt') && (item.qid === 'movie' || item.q === 'feature' || item.q === 'movie'))
    .slice(0, 6)
    .map((item) => ({
      id: `imdb:${item.l || query}${item.y ? ` (${item.y})` : ''}::${item.s || ''}`,
      title: item.l || query,
      year: item.y ? String(item.y) : '',
      industry: 'other',
      posterUrl: compactImdbPoster(item.i?.imageUrl),
      source: 'imdb',
      castPreview: item.s,
    }));
}

function parseStarringFromWikitext(wikitext: string): string[] {
  const match = wikitext.match(/\|\s*starring\s*=([\s\S]*?)(?=\n\s*\||\n\}\})/);
  if (!match) return [];

  let block = match[1];
  // Remove HTML comments & ref tags
  block = block.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').replace(/<ref[^/]*\/>/gi, '');
  // Extract [[Display|Target]] or [[Name]]
  const names: string[] = [];
  const lines = block
    .replace(/\{\{Plainlist\|/gi, '')
    .replace(/\{\{ubl\|/gi, '')
    .replace(/\{\{unbulleted list\|/gi, '')
    .replace(/\}\}/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .split(/[\n*|]/);

  for (let line of lines) {
    line = line.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2');
    line = line.replace(/\[\[([^\]]+)\]\]/g, '$1');
    line = stripBrackets(line.replace(/['{}[\]]/g, ''));
    if (!line || line.length < 2 || line.length > 45) continue;
    if (/^(see list|various|cast|starring)$/i.test(line)) continue;
    if (!names.includes(line)) names.push(line);
  }

  return names.slice(0, 7);
}

function parseInfoboxField(wikitext: string, field: string): string {
  const regex = new RegExp(`\\|\\s*${field}\\s*=([\\s\\S]*?)(?=\\n\\s*\\||\\n\\}\\})`, 'i');
  const match = wikitext.match(regex);
  if (!match) return '';
  return match[1]
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/<br\s*\/?>/gi, ', ')
    .replace(/[*[\]{}']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function resolveHeroAndHeroineFromNames(
  names: string[]
): Promise<{ hero: string; heroine: string; castOptions: CastOption[] }> {
  if (names.length === 0) return { hero: '', heroine: '', castOptions: [] };
  if (names.length === 1) {
    return {
      hero: names[0],
      heroine: '',
      castOptions: [{ name: names[0], gender: 'unknown' }],
    };
  }

  try {
    const queryTitles = names.slice(0, 6).map((n) => {
      const canon = getCanonicalName(n);
      return CANONICAL_WIKI_PAGES[normalizeGuess(canon)] || n;
    });
    const url = `${WIKIPEDIA_API}?action=query&titles=${encodeURIComponent(queryTitles.join('|'))}&prop=extracts&exintro=1&explaintext=1&exsentences=1&redirects=1&format=json`;
    const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });

    const genderByLowerName = new Map<string, 'male' | 'female'>();
    for (const page of Object.values(data.query?.pages || {})) {
      const ext = (page.extract || '').toLowerCase();
      if (!ext) continue;
      const detected: 'male' | 'female' | null =
        /\bactress\b/.test(ext) || /\bshe\b/.test(ext)
          ? 'female'
          : /\bactor\b/.test(ext) || /\bhe\b/.test(ext)
          ? 'male'
          : null;
      if (!detected) continue;
      genderByLowerName.set(page.title.toLowerCase(), detected);
      genderByLowerName.set(getCanonicalName(page.title).toLowerCase(), detected);
    }

    let hero = '';
    let heroine = '';
    const castOptions: CastOption[] = [];
    for (const rawName of names) {
      const name = getCanonicalName(rawName);
      if (!name) continue;
      const lower = name.toLowerCase();
      const rawLower = stripBrackets(rawName).toLowerCase();
      const gender =
        genderByLowerName.get(rawLower) ||
        genderByLowerName.get(lower) ||
        Array.from(genderByLowerName.entries()).find(([k]) => {
          const cleanK = stripBrackets(k);
          return (
            cleanK.includes(rawLower) ||
            rawLower.includes(cleanK) ||
            cleanK.includes(lower) ||
            lower.includes(cleanK)
          );
        })?.[1] ||
        'unknown';
      if (!castOptions.some((c) => c.name === name)) {
        castOptions.push({ name, gender });
      }
      if (!hero && gender === 'male') hero = name;
      else if (!heroine && gender === 'female') heroine = name;
    }

    if (!hero) hero = getCanonicalName(names[0] || '');
    if (!heroine) heroine = getCanonicalName(names.find((n) => getCanonicalName(n) !== hero) || '');
    return { hero, heroine, castOptions };
  } catch {
    return {
      hero: getCanonicalName(names[0] || ''),
      heroine: getCanonicalName(names[1] || ''),
      castOptions: names.map((n) => ({ name: getCanonicalName(n), gender: 'unknown' })),
    };
  }
}

async function getWikipediaMovieDetails(pageTitle: string): Promise<MovieDetails | null> {
  const url = `${WIKIPEDIA_API}?action=query&titles=${encodeURIComponent(pageTitle)}&prop=revisions|extracts|pageimages&rvprop=content&rvsection=0&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail&pithumbsize=340&pilicense=any&redirects=1&format=json`;
  const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });
  const page = Object.values(data.query?.pages || {})[0];
  if (!page || !page.title || page.title.startsWith('List of ')) return null;

  const wikitext = page.revisions?.[0]?.['*'] || '';
  const extract = page.extract || '';
  const starring = parseStarringFromWikitext(wikitext);
  if (starring.length === 0) return null;

  const { hero, heroine, castOptions } = await resolveHeroAndHeroineFromNames(starring);
  const title = cleanWikiFilmTitle(page.title);
  const year = extractYearFromText(`${page.title} ${extract}`);
  const industry = detectIndustryFromText(`${extract} ${parseInfoboxField(wikitext, 'language')}`);
  const director = parseInfoboxField(wikitext, 'director').split(',')[0]?.trim() || '';
  const genre = parseInfoboxField(wikitext, 'genre')
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');

  const hints: { label: string; value: string }[] = [
    { label: 'Industry', value: industryLabel(industry) },
  ];
  if (year) hints.push({ label: 'Release Year', value: year });
  if (director) hints.push({ label: 'Director', value: director });
  if (genre) hints.push({ label: 'Genre', value: genre });

  const sentences = extract.split(/(?<=\.)\s+/);
  if (sentences.length > 1) {
    const plotHint = maskPlotClue(sentences.slice(1).join(' '), title, hero, heroine);
    if (plotHint) hints.push({ label: 'Plot Clue', value: plotHint });
  }

  return {
    id: `wiki:${page.title}`,
    title,
    hero,
    heroine,
    year,
    industry,
    posterUrl: page.thumbnail?.source,
    cast: castOptions,
    hints,
  };
}

const CANONICAL_WIKI_PAGES: Record<string, string> = {
  vijay: 'C. Joseph Vijay',
  vikram: 'Vikram (actor)',
  suriya: 'Suriya',
  silambarasan: 'Silambarasan',
  dhanush: 'Dhanush',
  yash: 'Yash (actor)',
  sudeep: 'Sudeep',
  darshan: 'Darshan (actor)',
  prabhas: 'Prabhas',
  'n t rama rao jr': 'N. T. Rama Rao Jr.',
  rajinikanth: 'Rajinikanth',
  'kamal haasan': 'Kamal Haasan',
  'ajith kumar': 'Ajith Kumar',
  'vijay sethupathi': 'Vijay Sethupathi',
  'vijay deverakonda': 'Vijay Deverakonda',
  'trisha krishnan': 'Trisha Krishnan',
  'anushka shetty': 'Anushka Shetty',
  'samantha ruth prabhu': 'Samantha Ruth Prabhu',
};

function matchesActorOrAlias(canonicalName: string, query: string): boolean {
  const q = normalizeGuess(query);
  if (!q) return true;
  if (canonicalName.toLowerCase().includes(q)) return true;
  const group = ALIAS_GROUPS.find((g) => normalizeGuess(g[0]) === normalizeGuess(canonicalName));
  if (!group) return false;
  return group.some((alias) => normalizeGuess(alias).includes(q));
}

function getCatalogActors(query: string, industry: MovieIndustry): ActorSuggestion[] {
  const counts = new Map<string, { industry: Exclude<MovieIndustry, 'all'>; count: number }>();

  for (const m of CURATED_CATALOG) {
    if (industry !== 'all' && m.industry !== industry) continue;
    for (const person of [m.hero, m.heroine]) {
      const clean = getCanonicalName(person);
      if (!clean || !matchesActorOrAlias(clean, query)) continue;
      const existing = counts.get(clean);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(clean, { industry: m.industry, count: 1 });
      }
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12)
    .map(([name, info]) => ({
      id: `actor:${name}`,
      name,
      industry: info.industry,
      source: 'catalog',
      subtitle: `${industryLabel(info.industry).split(' ')[0]} · Featured + Full Filmography`,
    }));
}

function formatWikiActorSubtitle(extract: string, detectedInd: Exclude<MovieIndustry, 'all'> | 'other'): string {
  const role = /\bactress\b/i.test(extract) ? 'Actress' : 'Actor';
  if (detectedInd !== 'other') {
    return `${industryLabel(detectedInd).split(' ')[0]} ${role}`;
  }
  const clean = extract.replace(/\s+/g, ' ').trim();
  const short = clean.replace(/^.*?\bis an?\s+/i, '').slice(0, 48).trim();
  return short || role;
}

export async function searchActors(
  query: string,
  rawIndustry?: string
): Promise<ActorSuggestion[]> {
  const industry = normalizeIndustry(rawIndustry);
  const trimmed = query.trim();
  const catalogActors = getCatalogActors(trimmed, industry);

  if (!trimmed) {
    return catalogActors;
  }

  const cacheKey = `actors:${industry}:${trimmed.toLowerCase()}`;
  const cached = getCached(actorSearchCache, cacheKey);
  if (cached) return cached;

  const tmdbKey = getTmdbKey();
  if (tmdbKey) {
    try {
      const url = `${TMDB_BASE}/search/person?api_key=${encodeURIComponent(tmdbKey)}&query=${encodeURIComponent(trimmed)}&include_adult=false&page=1`;
      const data = await fetchJson<{
        results?: { id: number; name: string; known_for_department?: string }[];
      }>(url);
      const tmdbActors: ActorSuggestion[] = (data.results || [])
        .filter((p) => !p.known_for_department || p.known_for_department === 'Acting')
        .slice(0, 8)
        .map((p) => ({
          id: `tmdbperson:${p.id}:${getCanonicalName(p.name)}`,
          name: getCanonicalName(p.name),
          industry: industry !== 'all' ? industry : 'other',
          source: 'tmdb',
          subtitle: 'Actor',
        }));
      if (tmdbActors.length > 0) {
        setCached(actorSearchCache, cacheKey, tmdbActors, 5 * 60 * 1000);
        return tmdbActors;
      }
    } catch {
      // Fallback to Wikipedia
    }
  }

  const results: ActorSuggestion[] = [...catalogActors];
  // Track canonical actor+industry keys so aliases of the SAME person merge,
  // while DIFFERENT actors with the same name in different contexts stay distinct!
  const seenKeys = new Set(results.map((a) => `${a.name.toLowerCase()}:${a.industry}`));

  try {
    const indWord = industry !== 'all' ? ` ${INDUSTRY_KEYWORDS[industry]}` : '';
    const gsrsearch = `${trimmed}${indWord} actor`;
    const url = `${WIKIPEDIA_API}?action=query&generator=search&gsrsearch=${encodeURIComponent(gsrsearch)}&gsrlimit=12&prop=extracts&exintro=1&explaintext=1&exsentences=1&format=json`;
    const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });
    const pages = Object.values(data.query?.pages || {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    for (const p of pages) {
      const ext = p.extract || '';
      const lowerExt = ext.toLowerCase();
      if (!/\b(actor|actress)\b/.test(lowerExt)) continue;
      if (/^(list of|awards|category:|timeline of)|filmography|discography|awards and nominations/i.test(p.title)) continue;
      const canonicalName = getCanonicalName(p.title);
      if (!canonicalName) continue;

      const detectedInd = detectIndustryFromText(lowerExt);
      if (industry !== 'all' && detectedInd !== 'other' && detectedInd !== industry) {
        continue;
      }

      const actorInd = detectedInd !== 'other' ? detectedInd : industry !== 'all' ? industry : 'other';
      const dedupeKey = `${canonicalName.toLowerCase()}:${actorInd}`;
      const alreadyHasSameNameInCatalog = results.some(
        (r) => r.source === 'catalog' && r.name.toLowerCase() === canonicalName.toLowerCase() && r.industry === actorInd
      );
      if (seenKeys.has(dedupeKey) || alreadyHasSameNameInCatalog) continue;

      seenKeys.add(dedupeKey);
      results.push({
        id: `wikiactor:${p.title}`,
        name: canonicalName,
        industry: actorInd,
        source: 'wikipedia',
        subtitle: formatWikiActorSubtitle(ext, detectedInd),
      });
    }
  } catch (err) {
    console.warn('Wikipedia actor search failed:', err);
  }

  const finalActors = results.slice(0, 12);
  if (finalActors.length > 0) {
    setCached(actorSearchCache, cacheKey, finalActors, 5 * 60 * 1000);
  }
  return finalActors;
}

interface WikiParseResponse {
  parse?: {
    title?: string;
    sections?: { index: string; line: string }[];
    links?: { ns: number; '*': string; exists?: string }[];
    wikitext?: { '*': string };
  };
}

async function extractFilmsFromWikiPage(
  pageTitle: string,
  section?: string
): Promise<MovieSuggestion[]> {
  const url = `${WIKIPEDIA_API}?action=parse&page=${encodeURIComponent(pageTitle)}${section ? `&section=${encodeURIComponent(section)}` : ''}&prop=wikitext&redirects=1&format=json`;
  const data = await fetchJson<WikiParseResponse>(url, { 'User-Agent': USER_AGENT });
  const wt = data.parse?.wikitext?.['*'] || '';
  const matches = [
    ...wt.matchAll(/''\[\[([^\]|]+)(?:\|([^\]]+))?\]\]''/g),
    ...wt.matchAll(/\[\[([^\]|]+)\|''([^']+)''\]\]/g),
  ];
  const films: MovieSuggestion[] = [];
  const seen = new Set<string>();

  for (const m of matches) {
    const wikiPage = m[1].trim();
    const display = stripBrackets(m[2] || m[1]);
    if (!display || seen.has(display.toLowerCase())) continue;
    if (
      /^(list of |category:|file:|template:|wikipedia:)|award|filmography|discography|festival|television|\bcinema\b/i.test(
        wikiPage
      )
    ) {
      continue;
    }
    seen.add(display.toLowerCase());
    films.push({
      id: `wiki:${wikiPage}`,
      title: display,
      year: extractYearFromText(wikiPage),
      industry: 'other',
      source: 'wikipedia',
    });
  }

  return films;
}

async function resolveWikiActorPage(actorName: string, industry: MovieIndustry): Promise<string | null> {
  const canonical = getCanonicalName(actorName);
  const direct = CANONICAL_WIKI_PAGES[normalizeGuess(canonical)];
  if (direct) return direct;

  const indWord = industry !== 'all' ? ` ${INDUSTRY_KEYWORDS[industry]}` : '';
  const url = `${WIKIPEDIA_API}?action=query&generator=search&gsrsearch=${encodeURIComponent(`${canonical}${indWord} actor`)}&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&exsentences=1&format=json`;
  const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });
  const pages = Object.values(data.query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );
  const match = pages.find((p) => {
    const ext = (p.extract || '').toLowerCase();
    return /\b(actor|actress)\b/.test(ext) && !/filmography/i.test(p.title);
  });
  return match?.title || null;
}

export async function getMoviesByActor(
  actorIdOrName: string,
  query: string = '',
  rawIndustry?: string,
  options: { limit?: number; enrichPosters?: boolean } = {}
): Promise<MovieSuggestion[]> {
  const industry = normalizeIndustry(rawIndustry);
  const rawActor = actorIdOrName.trim();
  if (!rawActor) return [];

  const limit = options.limit ?? 45;
  const shouldEnrichPosters = options.enrichPosters !== false;

  let actorName = rawActor;
  let wikiPage: string | null = null;
  let tmdbPersonId: string | null = null;

  if (rawActor.startsWith('wikiactor:')) {
    wikiPage = rawActor.slice(10);
    actorName = getCanonicalName(wikiPage);
  } else if (rawActor.startsWith('actor:')) {
    actorName = getCanonicalName(rawActor.slice(6));
  } else if (rawActor.startsWith('tmdbperson:')) {
    const parts = rawActor.split(':');
    tmdbPersonId = parts[1] || null;
    actorName = getCanonicalName(parts.slice(2).join(':'));
  } else {
    actorName = getCanonicalName(rawActor);
  }

  const cacheKey = `${actorName.toLowerCase()}:${wikiPage || ''}:${industry}`;
  let allActorMovies = getCached(actorMoviesCache, cacheKey);

  if (!allActorMovies) {
    const collected: MovieSuggestion[] = [];
    const seen = new Set<string>();
    const addUnique = (item: MovieSuggestion) => {
      const k = normalizeGuess(item.title);
      if (!k || seen.has(k)) return;
      seen.add(k);
      collected.push(item);
    };

    // 1. Curated catalog matches using exact canonical/alias actor equality (no cross-actor bleed!)
    for (const m of CURATED_CATALOG) {
      if (industry !== 'all' && m.industry !== industry) continue;
      if (areSameActor(m.hero, actorName) || areSameActor(m.heroine, actorName)) {
        addUnique({
          id: m.id,
          title: m.title,
          year: m.year,
          industry: m.industry,
          source: 'catalog',
          hero: m.hero,
          heroine: m.heroine,
        });
      }
    }

    // 2. TMDB person credits if available
    const tmdbKey = getTmdbKey();
    if (tmdbKey && tmdbPersonId) {
      try {
        const url = `${TMDB_BASE}/person/${encodeURIComponent(tmdbPersonId)}/movie_credits?api_key=${encodeURIComponent(tmdbKey)}`;
        const credits = await fetchJson<{ cast?: TmdbMovieResult[] }>(url);
        const targetLang = industry !== 'all' ? INDUSTRY_TO_LANGUAGE[industry] : null;
        for (const m of (credits.cast || []).filter((x) => (targetLang ? x.original_language === targetLang : true))) {
          addUnique({
            id: `tmdb:${m.id}`,
            title: stripBrackets(m.title),
            year: m.release_date ? m.release_date.slice(0, 4) : '',
            industry: (m.original_language && LANGUAGE_TO_INDUSTRY[m.original_language]) || 'other',
            posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w92${m.poster_path}` : undefined,
            source: 'tmdb',
          });
        }
      } catch {
        // Fallback to Wikipedia
      }
    }

    // 3. Wikipedia actor filmography (resolve redirects so "Vijay (actor)" -> "C. Joseph Vijay" works!)
    try {
      const targetWikiPage = wikiPage || (await resolveWikiActorPage(actorName, industry));
      if (targetWikiPage) {
        const secRes = await fetchJson<WikiParseResponse>(
          `${WIKIPEDIA_API}?action=parse&page=${encodeURIComponent(targetWikiPage)}&prop=sections&redirects=1&format=json`,
          { 'User-Agent': USER_AGENT }
        );
        const resolvedWikiPage = secRes.parse?.title || targetWikiPage;
        const sections = secRes.parse?.sections || [];
        const filmSection =
          sections.find((s) => /^filmography$/i.test(s.line.trim())) ||
          sections.find((s) => /filmography/i.test(s.line)) ||
          sections.find((s) => /^films?$/i.test(s.line.trim()));
        if (filmSection) {
          const linkRes = await fetchJson<WikiParseResponse>(
            `${WIKIPEDIA_API}?action=parse&page=${encodeURIComponent(resolvedWikiPage)}&section=${encodeURIComponent(filmSection.index)}&prop=links&redirects=1&format=json`,
            { 'User-Agent': USER_AGENT }
          );
          const dedicatedPage = (linkRes.parse?.links || []).find((l) =>
            /filmography|list of .*films/i.test(l['*'])
          )?.['*'];

          const wikiFilms = dedicatedPage
            ? await extractFilmsFromWikiPage(dedicatedPage)
            : await extractFilmsFromWikiPage(resolvedWikiPage, filmSection.index);

          for (const wf of wikiFilms) {
            addUnique({
              ...wf,
              industry: industry !== 'all' ? industry : wf.industry,
            });
          }
        }
      }
    } catch (err) {
      console.warn('Wikipedia filmography lookup failed:', err);
    }

    allActorMovies = collected;
    if (allActorMovies.length > 0) {
      setCached(actorMoviesCache, cacheKey, allActorMovies, 10 * 60 * 1000);
    }
  }

  const q = query.trim().toLowerCase();
  const filtered = (
    q ? allActorMovies.filter((m) => m.title.toLowerCase().includes(q)) : allActorMovies
  ).slice(0, limit);
  if (shouldEnrichPosters && filtered.length > 0) {
    await enrichSearchPosters(filtered.slice(0, 20));
  }
  return filtered;
}

function searchCatalog(query: string, industry: MovieIndustry): MovieSuggestion[] {
  const q = query.trim().toLowerCase();
  return CURATED_CATALOG.filter((m) => {
    const matchesIndustry = industry === 'all' || m.industry === industry;
    const matchesQuery = !q || m.title.toLowerCase().includes(q);
    return matchesIndustry && matchesQuery;
  })
    .slice(0, 8)
    .map((m) => ({
      id: m.id,
      title: m.title,
      year: m.year,
      industry: m.industry,
      source: 'catalog',
      hero: m.hero,
      heroine: m.heroine,
    }));
}

export async function searchMovies(
  query: string,
  rawIndustry?: string,
  actor?: string
): Promise<MovieSuggestion[]> {
  const industry = normalizeIndustry(rawIndustry);
  if (actor && actor.trim()) {
    return getMoviesByActor(actor.trim(), query, industry);
  }
  const trimmed = query.trim();
  if (!trimmed) {
    const initialCatalog = searchCatalog('', industry);
    await enrichSearchPosters(initialCatalog);
    return initialCatalog;
  }

  const cacheKey = `${industry}:${trimmed.toLowerCase()}`;
  const cached = getCached(searchCache, cacheKey);
  if (cached) return cached;

  const catalogMatches = searchCatalog(trimmed, industry);
  const tmdbKey = getTmdbKey();

  if (tmdbKey) {
    try {
      const tmdbResults = await searchTmdb(trimmed, industry, tmdbKey);
      if (tmdbResults.length > 0) {
        setCached(searchCache, cacheKey, tmdbResults, 5 * 60 * 1000);
        return tmdbResults;
      }
    } catch (err) {
      console.warn('TMDB search failed, falling back:', err);
    }
  }

  const [wikiSettled, imdbSettled] = await Promise.allSettled([
    searchWikipediaMovies(trimmed, industry),
    searchImdbMovies(trimmed),
  ]);

  const wikiResults = wikiSettled.status === 'fulfilled' ? wikiSettled.value : [];
  const imdbResults = imdbSettled.status === 'fulfilled' ? imdbSettled.value : [];
  const includeImdbInList = industry === 'all' || industry === 'hollywood';

  const byKey = new Map<string, MovieSuggestion>();
  const combined: MovieSuggestion[] = [];
  const mergeItems = [...catalogMatches, ...wikiResults, ...(includeImdbInList ? imdbResults : [])];
  for (const item of mergeItems) {
    const key = `${item.title.toLowerCase()}:${item.year}`;
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.posterUrl && item.posterUrl) {
        existing.posterUrl = item.posterUrl;
      }
      continue;
    }
    byKey.set(key, item);
    combined.push(item);
  }

  // Also enrich posters from IMDb results when industry filter excluded IMDb rows from the main list
  if (!includeImdbInList && imdbResults.length > 0) {
    for (const item of combined) {
      if (item.posterUrl) continue;
      const imdbHit = imdbResults.find(
        (m) =>
          m.posterUrl &&
          m.title.toLowerCase() === item.title.toLowerCase() &&
          (!item.year || !m.year || m.year === item.year)
      );
      if (imdbHit?.posterUrl) item.posterUrl = imdbHit.posterUrl;
    }
  }

  const finalResults = combined.slice(0, 10);
  await enrichSearchPosters(finalResults);
  if (finalResults.length > 0) {
    setCached(searchCache, cacheKey, finalResults, 5 * 60 * 1000);
  }
  return finalResults;
}

export async function getMovieDetails(id: string): Promise<MovieDetails | null> {
  const cached = getCached(detailsCache, id);
  if (cached) return cached;

  if (id.startsWith('tmdb:')) {
    const tmdbKey = getTmdbKey();
    if (!tmdbKey) return null;
    const details = await getTmdbDetails(id.slice(5), tmdbKey);
    setCached(detailsCache, id, details, 30 * 60 * 1000);
    return details;
  }

  if (id.startsWith('wiki:')) {
    const details = await getWikipediaMovieDetails(id.slice(5));
    if (details) setCached(detailsCache, id, details, 30 * 60 * 1000);
    return details;
  }

  if (id.startsWith('imdb:')) {
    const [titleWithYear, castCsv] = id.slice(5).split('::');
    const yearMatch = titleWithYear.match(/\((\d{4})\)$/);
    const year = yearMatch ? yearMatch[1] : '';
    const title = stripBrackets(titleWithYear);

    // Try Wikipedia first for cleaner language/cast metadata, fallback to IMDb cast string
    try {
      const wikiMatches = await searchWikipediaMovies(title, 'all');
      if (wikiMatches[0]) {
        const wikiDetails = await getWikipediaMovieDetails(wikiMatches[0].id.slice(5));
        if (wikiDetails && wikiDetails.hero && wikiDetails.heroine) {
          setCached(detailsCache, id, wikiDetails, 30 * 60 * 1000);
          return wikiDetails;
        }
      }
    } catch {
      // fallback below
    }

    const names = (castCsv || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const { hero, heroine, castOptions } = await resolveHeroAndHeroineFromNames(names);
    const details: MovieDetails = {
      id,
      title,
      hero,
      heroine,
      year,
      industry: 'other',
      cast: castOptions,
      hints: year ? [{ label: 'Release Year', value: year }] : [],
    };
    setCached(detailsCache, id, details, 30 * 60 * 1000);
    return details;
  }

  const cat = CURATED_CATALOG.find((m) => m.id === id);
  if (!cat) return null;

  const posterUrl = await resolvePosterForTitle(cat.title, cat.year, cat.industry);
  const details: MovieDetails = {
    id: cat.id,
    title: cat.title,
    hero: cat.hero,
    heroine: cat.heroine,
    year: cat.year,
    industry: cat.industry,
    posterUrl,
    hints: [
      { label: 'Industry', value: industryLabel(cat.industry) },
      { label: 'Release Year', value: cat.year },
      { label: 'Genre', value: cat.genre },
    ],
  };
  setCached(detailsCache, id, details, 30 * 60 * 1000);
  return details;
}

async function getRandomWikipediaCategoryMovie(
  industry: Exclude<MovieIndustry, 'all'>,
  excludedSet: Set<string>
): Promise<MovieDetails | null> {
  const categories = WIKIPEDIA_CATEGORIES[industry];
  if (!categories || categories.length === 0) return null;

  const pickedCat = categories[Math.floor(Math.random() * categories.length)];
  let titles = getCached(categoryPoolCache, pickedCat);

  if (!titles) {
    const url = `${WIKIPEDIA_API}?action=query&list=categorymembers&cmtitle=${encodeURIComponent(pickedCat)}&cmlimit=100&cmnamespace=0&format=json`;
    const data = await fetchJson<WikipediaQueryResponse>(url, { 'User-Agent': USER_AGENT });
    titles = (data.query?.categorymembers || [])
      .map((m) => m.title)
      .filter((t) => !t.startsWith('List of ') && !t.startsWith('Template:'));
    if (titles.length > 0) {
      setCached(categoryPoolCache, pickedCat, titles, 60 * 60 * 1000);
    }
  }

  if (!titles || titles.length === 0) return null;

  const candidates = titles
    .filter((t) => !excludedSet.has(cleanWikiFilmTitle(t).toLowerCase()))
    .sort(() => Math.random() - 0.5)
    .slice(0, 4);

  for (const title of candidates) {
    try {
      const details = await getWikipediaMovieDetails(title);
      if (details && details.hero && details.heroine && details.title) {
        if (details.industry === 'other') details.industry = industry;
        return details;
      }
    } catch {
      // try next candidate
    }
  }

  return null;
}

export async function getRandomMovie(
  rawIndustry?: string,
  excludeTitles: string[] = [],
  actor?: string
): Promise<MovieDetails> {
  const industry = normalizeIndustry(rawIndustry);
  const tmdbKey = getTmdbKey();
  const excludedSet = new Set(excludeTitles.map((t) => t.trim().toLowerCase()));

  if (actor && actor.trim()) {
    try {
      const actorMovies = await getMoviesByActor(actor.trim(), '', industry, {
        limit: 150,
        enrichPosters: false,
      });
      const excludedNorm = new Set(excludeTitles.map((t) => normalizeGuess(t)));
      const unseenActorMovies = actorMovies.filter(
        (m) => !excludedNorm.has(normalizeGuess(m.title))
      );
      const pool = unseenActorMovies.length > 0 ? unseenActorMovies : actorMovies;
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 8);

      for (const candidate of shuffled) {
        const det = await getMovieDetails(candidate.id);
        if (det && det.hero && det.heroine && det.title) {
          return det;
        }
      }
    } catch (err) {
      console.warn('Actor random movie failed, falling back:', err);
    }
  }

  const targetIndustry: Exclude<MovieIndustry, 'all'> =
    industry === 'all'
      ? (['hollywood', 'kollywood', 'tollywood', 'bollywood', 'mollywood', 'sandalwood'][
          Math.floor(Math.random() * 6)
        ] as Exclude<MovieIndustry, 'all'>)
      : industry;

  if (tmdbKey) {
    try {
      const lang = INDUSTRY_TO_LANGUAGE[targetIndustry];
      const minVotes = lang === 'en' ? 300 : 15;
      const pages = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 2);

      for (const page of pages) {
        const url = `${TMDB_BASE}/discover/movie?api_key=${encodeURIComponent(tmdbKey)}&with_original_language=${lang}&sort_by=popularity.desc&vote_count.gte=${minVotes}&include_adult=false&page=${page}`;
        const discover = await fetchJson<{ results: TmdbMovieResult[] }>(url);
        const candidates = (discover.results || [])
          .filter((m) => !excludedSet.has(m.title.trim().toLowerCase()))
          .sort(() => Math.random() - 0.5)
          .slice(0, 5);

        for (const candidate of candidates) {
          const details = await getTmdbDetails(String(candidate.id), tmdbKey);
          if (details.hero && details.heroine && details.title) {
            return details;
          }
        }
      }
    } catch (err) {
      console.warn('TMDB random movie failed, falling back:', err);
    }
  }

  // Mix curated popular movies with Wikipedia's large category pool (hundreds of films per industry)
  const useWikiPool = Math.random() < 0.7;
  if (useWikiPool) {
    try {
      const wikiMovie = await getRandomWikipediaCategoryMovie(targetIndustry, excludedSet);
      if (wikiMovie) {
        return wikiMovie;
      }
    } catch (err) {
      console.warn('Wikipedia random movie failed, using curated catalog:', err);
    }
  }

  const industryPool =
    industry === 'all'
      ? CURATED_CATALOG
      : CURATED_CATALOG.filter((m) => m.industry === industry);

  const unseenPool = industryPool.filter(
    (m) => !excludedSet.has(m.title.trim().toLowerCase())
  );

  let pool = unseenPool;
  if (pool.length === 0) {
    const recentOrder = new Map<string, number>();
    excludeTitles.forEach((t, idx) => recentOrder.set(t.trim().toLowerCase(), idx));
    const sorted = [...industryPool].sort(
      (a, b) =>
        (recentOrder.get(a.title.toLowerCase()) ?? -1) -
        (recentOrder.get(b.title.toLowerCase()) ?? -1)
    );
    pool = sorted.length > 0 ? [sorted[0]] : industryPool;
  }

  const picked = pool[Math.floor(Math.random() * pool.length)] || CURATED_CATALOG[0];
  const posterUrl = await resolvePosterForTitle(picked.title, picked.year, picked.industry);

  return {
    id: picked.id,
    title: picked.title,
    hero: picked.hero,
    heroine: picked.heroine,
    year: picked.year,
    industry: picked.industry,
    posterUrl,
    hints: [
      { label: 'Industry', value: industryLabel(picked.industry) },
      { label: 'Release Year', value: picked.year },
      { label: 'Genre', value: picked.genre },
    ],
  };
}

export function getDailySeedMovie(dateKey: string): MovieDetails {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const picked = CURATED_CATALOG[hash % CURATED_CATALOG.length] || CURATED_CATALOG[0];
  return {
    id: picked.id,
    title: picked.title,
    hero: picked.hero,
    heroine: picked.heroine,
    year: picked.year,
    industry: picked.industry,
    hints: [
      { label: 'Industry', value: industryLabel(picked.industry) },
      { label: 'Release Year', value: picked.year },
      { label: 'Genre', value: picked.genre },
    ],
  };
}
