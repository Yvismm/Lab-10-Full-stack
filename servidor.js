require("colors");
let http = require("http");
let express = require("express");
let bodyParser = require("body-parser");
var mongodb = require("mongodb");

const MongoClient = mongodb.MongoClient;
const uri = `mongodb://localhost:27017`;
const client = new MongoClient(uri, { useNewUrlParser: true });

var dbo = client.db("exemplo_bd");
var usuarios = dbo.collection("usuarios");



let app = express();
app.get("/", function (req, res) {
    res.redirect("/Projects.html");
});

app.get("/Projects.html", function (req, res) {
    res.sendFile(__dirname + "/public/project.html");
});
app.use(express.static("./public"));
app.use(bodyParser.urlencoded({extended: false }))
app.use(bodyParser.json())
app.set('view engine', 'ejs');
app.set('views', './views');

let server = http.createServer(app);
server.listen(80);





console.log("Servidor Rodando ...".rainbow);

/////////////////////////////////////////////////

app.post("/cadastrar", function(req, res){
    let nome = req.body.nome;
    let sobrenome = req.body.sobrenome;
    let senha = req.body.senha;
    let email = req.body.email;
    

    console.log(nome, sobrenome, email, senha);
    res.render("resposta.ejs", {nome_template: "Yvis", sobrenome_template: "Morales"});
    

})

app.get("/cadastrar", function(req, res){
    let nome = req.query.nome;
    let sobrenome = req.query.sobrenome;
    let senha = req.query.senha;
    let email = req.query.email;
    

    console.log(nome, sobrenome, email, senha);
    res.render("resposta.ejs", {nome_template: nome, sobrenome_template: sobrenome});
    

})

/////////////////////////////////////////

app.post("/cadastrar_usuario", function(req, resp) {
    var data = { 
        db_nome: req.body.nome,
        db_login: req.body.login,
        db_senha: req.body.senha };

    usuarios.insertOne(data, function (err) {
      if (err) {
        console.log(err);
        resp.render('resposta_usuario.ejs', {resposta: "Erro ao cadastrar usuário!"})
      }else {
        resp.render('resposta_usuario.ejs', {resposta: "Usuário cadastrado com sucesso!"})        
      };
    });
  });

app.post("/logar_usuario", function(req,res){
  let login = req.body.login;
  let senha = req.body.senha;

  let data = {db_login: login, db_senha: senha}

  usuarios.find(data).toArray(function(err, itens){
    if(err) {
      res.render('resposta_usuario.ejs', {resposta: "Erro ao Buscar usuário!"})
    }else if(itens.length == 0){
      res.render('resposta_usuario.ejs', {resposta: "Usuário/Senha não encontrado!"})
    }else {
      res.render('resposta_usuario.ejs', {resposta: "Usuário Logado Com Sucesso!"})
    }
  })
})

app.post("/editar_usuario", async function(req, res){
  let login = req.body.login;
  let senha = req.body.senha;
  let novasenha = req.body.novasenha;

  let data = {db_login: login, db_senha: senha};
  let newdata = {$set: {db_senha: novasenha}}

  const result = await usuarios.updateOne(data, newdata);
  console.log(result);

  if(result.matchedCount == 0){
    res.render('resposta_usuario.ejs', {resposta: "Usuário/Senha não encontrado!"})
  }else{
    res.render('resposta_usuario.ejs', {resposta: "Senha atualizada com Sucesso!"})
  }

})

app.post("/remover_usuario", async function(req, res){
  let login = req.body.login;
  let senha = req.body.senha;
  let data = {db_login: login, db_senha: senha};

  const result = await usuarios.deleteOne(data);
  console.log(result);

  if(result.deletedCount == 0){
    res.render('resposta_usuario.ejs', {resposta: "Usuário/Senha não encontrado!"})
  }else{
    res.render('resposta_usuario.ejs', {resposta: "Usuário removido com sucesso!"})
  }

})
app.post("/logar_usuario", function(req, resp) {
  var data = {db_login: req.body.login, db_senha: req.body.senha };

  usuarios.find(data).toArray(function(err, items) {
    console.log(items);
    if (items.length == 0) {
        resp.render('resposta_usuario.ejs', {resposta: "Usuário/senha não encontrado!"})
    }else if (err) {
      resp.render('resposta_usuario.ejs', {resposta: "Erro ao logar usuário!"})
    }else {
      resp.render('resposta_usuario.ejs', {resposta: "Usuário logado com sucesso!"})        
    };
  });
});
  

///////////////////////////////////////////////////

// Usa a conexão com o MongoDB que já existe no projeto.
const posts = dbo.collection("posts");

function cadastrarPost(titulo, resumo, conteudo) {
    return posts.insertOne({ titulo, resumo, conteudo });
}

function buscarPosts() {
    return posts.find({}).toArray();
}

app.get("/blog", async function (req, res) {
    const lista = await buscarPosts();
    res.render("blog.ejs", { posts: lista });
});

app.post("/cadastrar_post", async function (req, res) {
    const { titulo, resumo, conteudo } = req.body || {};
    const campos = [titulo, resumo, conteudo];

    if (!campos.every(campo => typeof campo === "string" && campo.trim())) {
        return res.status(400).send("Preencha todos os campos.");
    }

    await cadastrarPost(titulo.trim(), resumo.trim(), conteudo.trim());
    res.redirect(303, "/blog");
});

