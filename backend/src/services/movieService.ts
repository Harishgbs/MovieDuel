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
  source: 'tmdb' | 'wikidata' | 'catalog';
  hero?: string;
  heroine?: string;
}

export interface MovieDetails {
  id: string;
  title: string;
  hero: string;
  heroine: string;
  year: string;
  industry: Exclude<MovieIndustry, 'all'> | 'other';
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
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const USER_AGENT = 'MovieDuel/1.0 (https://github.com/movie-duel)';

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
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

interface TmdbMovieResult {
  id: number;
  title: string;
  release_date?: string;
  original_language?: string;
  poster_path?: string | null;
}

interface TmdbCastMember {
  name: string;
  gender: number; // 1 = female, 2 = male, 0 = unspecified
  order: number;
}

interface TmdbMovieDetailResponse {
  id: number;
  title: string;
  release_date?: string;
  original_language?: string;
  genres?: { name: string }[];
  credits?: {
    cast?: TmdbCastMember[];
  };
}

function extractHeroAndHeroine(cast: TmdbCastMember[]): { hero: string; heroine: string } {
  const sorted = [...cast].sort((a, b) => a.order - b.order);
  const maleLead = sorted.find((c) => c.gender === 2) || sorted[0];
  const femaleLead =
    sorted.find((c) => c.gender === 1 && c.name !== maleLead?.name) ||
    sorted.find((c) => c.name !== maleLead?.name);

  return {
    hero: maleLead?.name || '',
    heroine: femaleLead?.name || '',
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

  const mapped: MovieSuggestion[] = (data.results || [])
    .filter((m) => (targetLang ? m.original_language === targetLang : true))
    .slice(0, 8)
    .map((m) => ({
      id: `tmdb:${m.id}`,
      title: m.title,
      year: m.release_date ? m.release_date.slice(0, 4) : '',
      industry: (m.original_language && LANGUAGE_TO_INDUSTRY[m.original_language]) || 'other',
      posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w92${m.poster_path}` : undefined,
      source: 'tmdb',
    }));

  return mapped;
}

async function getTmdbDetails(tmdbId: string, apiKey: string): Promise<MovieDetails> {
  const url = `${TMDB_BASE}/movie/${encodeURIComponent(tmdbId)}?api_key=${encodeURIComponent(apiKey)}&append_to_response=credits`;
  const data = await fetchJson<TmdbMovieDetailResponse>(url);
  const cast = data.credits?.cast || [];
  const { hero, heroine } = extractHeroAndHeroine(cast);
  const ind = (data.original_language && LANGUAGE_TO_INDUSTRY[data.original_language]) || 'other';
  const year = data.release_date ? data.release_date.slice(0, 4) : '';

  const hints: { label: string; value: string }[] = [{ label: 'Industry', value: industryLabel(ind) }];
  if (year) hints.push({ label: 'Release Year', value: year });
  if (data.genres && data.genres.length > 0) {
    hints.push({ label: 'Genre', value: data.genres.slice(0, 2).map((g) => g.name).join(', ') });
  }

  return {
    id: `tmdb:${data.id}`,
    title: data.title,
    hero,
    heroine,
    year,
    industry: ind,
    hints,
  };
}

interface WikidataSearchResponse {
  search?: {
    id: string;
    label?: string;
    description?: string;
  }[];
}

interface WikidataEntity {
  labels?: Record<string, { value: string }>;
  claims?: Record<string, { mainsnak?: { datavalue?: { value?: { id?: string; time?: string } } } }[]>;
}

interface WikidataEntitiesResponse {
  entities?: Record<string, WikidataEntity>;
}

const WIKIDATA_LANGUAGE_QIDS: Record<string, Exclude<MovieIndustry, 'all'>> = {
  Q1860: 'hollywood', // English
  Q5885: 'kollywood', // Tamil
  Q8097: 'tollywood', // Telugu
  Q1568: 'bollywood', // Hindi
  Q36236: 'mollywood', // Malayalam
  Q33673: 'sandalwood', // Kannada
};

async function searchWikidata(
  query: string,
  industry: MovieIndustry
): Promise<MovieSuggestion[]> {
  const industryHint = industry !== 'all' ? ` ${industryLabel(industry).split(' ')[0]} film` : ' film';
  const searchTerm = `${query}${industryHint}`;
  const url = `${WIKIDATA_API}?action=wbsearchentities&search=${encodeURIComponent(searchTerm)}&language=en&format=json&type=item&limit=8`;
  const data = await fetchJson<WikidataSearchResponse>(url, { 'User-Agent': USER_AGENT });

  const filmResults = (data.search || []).filter((item) => {
    const desc = (item.description || '').toLowerCase();
    return desc.includes('film') || desc.includes('movie');
  });

  return filmResults.slice(0, 6).map((item) => {
    const yearMatch = (item.description || '').match(/\b(19\d{2}|20\d{2})\b/);
    return {
      id: `wd:${item.id}`,
      title: item.label || query,
      year: yearMatch ? yearMatch[1] : '',
      industry: industry !== 'all' ? industry : 'other',
      source: 'wikidata',
    };
  });
}

async function getWikidataDetails(qid: string): Promise<MovieDetails> {
  const filmUrl = `${WIKIDATA_API}?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=labels|claims&languages=en&format=json`;
  const filmData = await fetchJson<WikidataEntitiesResponse>(filmUrl, { 'User-Agent': USER_AGENT });
  const entity = filmData.entities?.[qid];
  if (!entity) throw new Error('Movie not found');

  const title = entity.labels?.en?.value || '';
  const castIds = (entity.claims?.P161 || [])
    .map((c) => c.mainsnak?.datavalue?.value?.id)
    .filter((id): id is string => Boolean(id))
    .slice(0, 10);

  const langId = entity.claims?.P364?.[0]?.mainsnak?.datavalue?.value?.id;
  const industry = (langId && WIKIDATA_LANGUAGE_QIDS[langId]) || 'other';

  const pubTime = entity.claims?.P577?.[0]?.mainsnak?.datavalue?.value?.time || '';
  const yearMatch = pubTime.match(/\+?(\d{4})/);
  const year = yearMatch ? yearMatch[1] : '';

  let hero = '';
  let heroine = '';

  if (castIds.length > 0) {
    const peopleUrl = `${WIKIDATA_API}?action=wbgetentities&ids=${castIds.join('|')}&props=labels|claims&languages=en&format=json`;
    const peopleData = await fetchJson<WikidataEntitiesResponse>(peopleUrl, { 'User-Agent': USER_AGENT });
    const entities = peopleData.entities || {};

    for (const pid of castIds) {
      const person = entities[pid];
      const name = person?.labels?.en?.value;
      if (!name) continue;
      const genderId = person?.claims?.P21?.[0]?.mainsnak?.datavalue?.value?.id;
      if (!hero && genderId === 'Q6581097') {
        hero = name;
      } else if (!heroine && genderId === 'Q6581072') {
        heroine = name;
      }
      if (hero && heroine) break;
    }

    if (!hero && castIds[0]) {
      hero = entities[castIds[0]]?.labels?.en?.value || '';
    }
    if (!heroine && castIds[1]) {
      const fallback = entities[castIds[1]]?.labels?.en?.value || '';
      if (fallback !== hero) heroine = fallback;
    }
  }

  const hints: { label: string; value: string }[] = [{ label: 'Industry', value: industryLabel(industry) }];
  if (year) hints.push({ label: 'Release Year', value: year });

  return {
    id: `wd:${qid}`,
    title,
    hero,
    heroine,
    year,
    industry,
    hints,
  };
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
  rawIndustry?: string
): Promise<MovieSuggestion[]> {
  const industry = normalizeIndustry(rawIndustry);
  const trimmed = query.trim();
  if (!trimmed) {
    return searchCatalog('', industry);
  }

  const catalogMatches = searchCatalog(trimmed, industry);
  const tmdbKey = getTmdbKey();

  if (tmdbKey) {
    try {
      const tmdbResults = await searchTmdb(trimmed, industry, tmdbKey);
      if (tmdbResults.length > 0) return tmdbResults;
    } catch (err) {
      console.warn('TMDB search failed, falling back:', err);
    }
  }

  try {
    const wikiResults = await searchWikidata(trimmed, industry);
    const seen = new Set(catalogMatches.map((m) => m.title.toLowerCase()));
    const combined = [
      ...catalogMatches,
      ...wikiResults.filter((w) => !seen.has(w.title.toLowerCase())),
    ];
    if (combined.length > 0) return combined.slice(0, 8);
  } catch (err) {
    console.warn('Wikidata search failed, using catalog fallback:', err);
  }

  return catalogMatches;
}

export async function getMovieDetails(id: string): Promise<MovieDetails | null> {
  if (id.startsWith('tmdb:')) {
    const tmdbKey = getTmdbKey();
    if (!tmdbKey) return null;
    return getTmdbDetails(id.slice(5), tmdbKey);
  }

  if (id.startsWith('wd:')) {
    return getWikidataDetails(id.slice(3));
  }

  const cat = CURATED_CATALOG.find((m) => m.id === id);
  if (!cat) return null;

  return {
    id: cat.id,
    title: cat.title,
    hero: cat.hero,
    heroine: cat.heroine,
    year: cat.year,
    industry: cat.industry,
    hints: [
      { label: 'Industry', value: industryLabel(cat.industry) },
      { label: 'Release Year', value: cat.year },
      { label: 'Genre', value: cat.genre },
    ],
  };
}

export async function getRandomMovie(
  rawIndustry?: string,
  excludeTitles: string[] = []
): Promise<MovieDetails> {
  const industry = normalizeIndustry(rawIndustry);
  const tmdbKey = getTmdbKey();
  const excludedSet = new Set(excludeTitles.map((t) => t.trim().toLowerCase()));

  if (tmdbKey) {
    try {
      const targetIndustry =
        industry === 'all'
          ? (['hollywood', 'kollywood', 'tollywood', 'bollywood', 'mollywood', 'sandalwood'][
              Math.floor(Math.random() * 6)
            ] as Exclude<MovieIndustry, 'all'>)
          : industry;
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
      console.warn('TMDB random movie failed, using catalog fallback:', err);
    }
  }

  const industryPool =
    industry === 'all'
      ? CURATED_CATALOG
      : CURATED_CATALOG.filter((m) => m.industry === industry);

  const unseenPool = industryPool.filter(
    (m) => !excludedSet.has(m.title.trim().toLowerCase())
  );

  // If user exhausted all movies in this industry, pick strictly the oldest played movie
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
