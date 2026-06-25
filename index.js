import express from "express";
import bodyParser from "body-parser";
import pg from "pg";



const db =new pg.Client({
  user: "postgres",
  host: "localhost",
  database :"world",
  password: "suman@123",
  port: 5432,
})

const app = express();
const port = process.env.PORT || 3000;


app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

db.connect();

async function checkvisited() {
  const result= await db.query("SELECT country_code FROM visited_countries");
  let countries=[];
  result.rows.forEach((country)=>{ 
    countries.push(country.country_code);
  });
  return countries;
  
}
app.get("/", async (req, res) => {
  const countries= await checkvisited();
  
  res.render("index.ejs",{countries:countries, total:countries.length});
});

app.post("/action", async (req, res) => {
  const input = req.body["country"].trim();
  const action = req.body["btnAction"];

  try {
    // Exact match lookup
    const result = await db.query(
      "SELECT country_code FROM countries WHERE LOWER(country_name) = $1;",
      [input.toLowerCase()]
    );

    if (result.rows.length > 0) {
      const countryCode = result.rows[0].country_code;

      if (action === "add") {
        try {
          await db.query("INSERT INTO visited_countries (country_code) VALUES ($1)", [countryCode]);
          res.redirect("/");
        } catch (err) {
          console.log(err);
          const countries = await checkvisited();
          res.render("index.ejs", {
            countries: countries,
            total: countries.length,
            error: "COUNTRY Has already been added, try again.",
          });
        }
      } 
      else if (action === "remove") {
        await db.query("DELETE FROM visited_countries WHERE country_code = $1", [countryCode]);
        res.redirect("/");
      }
    } else {
      const countries = await checkvisited();
      res.render("index.ejs", {
        countries: countries,
        total: countries.length,
        error: "COUNTRY name does not exist, try again.",
      });
    }
  } catch (err) {
    console.log(err);
    res.redirect("/");
  }
}); 

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});