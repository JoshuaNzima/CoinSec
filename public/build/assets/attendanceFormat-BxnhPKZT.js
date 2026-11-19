function s(s){return s?s.includes("T")?s.split("T")[1].substring(0,5):s.includes(" ")?s.split(" ")[1].substring(0,5):s.substring(0,5):"--:--"}export{s as f};
