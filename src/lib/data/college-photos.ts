/**
 * Campus photos for the home "Top colleges ranked by FormPoint" carousel (public/art/colleges, cropped from
 * Wikimedia Commons). Each licence requires the credit, so the slide shows it.
 */
export interface CollegePhoto {
  src: string;
  by: string;
  license: string;
  licenseUrl: string;
  source: string;
}

export const COLLEGE_PHOTOS: Record<string, CollegePhoto> = {
  "aiims-delhi": {
    src: "/art/colleges/aiims-delhi.webp", by: "Vishnoi M", license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:AIIMS_-New_Delhi%27s_Ward_Block.jpg",
  },
  "cmc-vellore": {
    src: "/art/colleges/cmc-vellore.webp", by: "Lubap", license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0",
    source: "https://commons.wikimedia.org/wiki/File:CMCH_Vellore.JPG",
  },
  "iim-ahmedabad": {
    src: "/art/colleges/iim-ahmedabad.webp", by: "Students of IIMA", license: "CC BY 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0",
    source: "https://commons.wikimedia.org/wiki/File:Indian_Institute_of_Management_Ahmedabad,_entrance_stairs.jpg",
  },
  "iim-bangalore": {
    src: "/art/colleges/iim-bangalore.webp", by: "Sanyam Bahga", license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    source: "https://commons.wikimedia.org/wiki/File:Indian_Institute_of_Management,_Bangalore_academic_block.jpg",
  },
  nlsiu: {
    src: "/art/colleges/nlsiu.webp", by: "Smuconlaw", license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:National_Law_School_of_India_University,_Bangalore,_India_-_20130524-05.JPG",
  },
};
