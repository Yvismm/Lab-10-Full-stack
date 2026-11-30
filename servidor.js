require("colors");
let http = require("http");
let express = require("express");
let bodyParser = require("body-parser");
var mongodb = require("mongodb");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { randomBytes } = require("crypto");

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
app.use(express.static(__dirname + "/public"));
app.use(bodyParser.urlencoded({extended: false }))
app.use(bodyParser.json())
app.set('view engine', 'ejs');
app.set("views", __dirname + "/views");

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

/////////////////////////////////////////////////


const usuariosCarros = dbo.collection("Usuarios");
const carros = dbo.collection("Carros");

app.use(session({
    secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax"
    }
}));

function verificarLogin(req, res, next) {
    if (!req.session.usuarioCarros) {
        return res.redirect("/carros/login");
    }

    next();
}

// Confere os campos recebidos pelo formulário de carros.
function lerCarro(body) {
    const { marca, modelo, ano, qtde_disponivel } = body;

    if (
        typeof marca !== "string" ||
        typeof modelo !== "string" ||
        typeof ano !== "string" ||
        typeof qtde_disponivel !== "string"
    ) {
        return null;
    }

    const anoNumero = Number(ano);
    const quantidade = Number(qtde_disponivel);

    if (
        !marca.trim() ||
        !modelo.trim() ||
        !ano.trim() ||
        !qtde_disponivel.trim() ||
        !Number.isSafeInteger(anoNumero) ||
        anoNumero <= 0 ||
        !Number.isSafeInteger(quantidade) ||
        quantidade < 0
    ) {
        return null;
    }

    return {
        marca: marca.trim(),
        modelo: modelo.trim(),
        ano: anoNumero,
        qtde_disponivel: quantidade
    };
}

// Confere o identificador enviado pelas rotas de alteração.
function verificarIdCarro(req, res, next) {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
        return res.status(400).send("Identificador de carro inválido.");
    }

    res.locals.idCarro = new mongodb.ObjectId(req.params.id);
    next();
}

// Página de cadastro de usuário.
app.get("/carros/cadastro", function (req, res) {
    res.render("cadastro_carros.ejs", { erro: "" });
});

// Cadastra um usuário.
app.post("/carros/cadastro", async function (req, res, next) {
    const { nome, login, senha } = req.body;

    if (
        ![nome, login, senha].every(
            campo => typeof campo === "string" && campo.trim()
        )
    ) {
        return res.status(400).render("cadastro_carros.ejs", {
            erro: "Preencha todos os campos."
        });
    }

    try {
        // Impede que dois usuários tenham o mesmo login.
        await usuariosCarros.createIndex(
            { login: 1 },
            { unique: true }
        );

        const senhaProtegida = await bcrypt.hash(senha, 12);

        await usuariosCarros.insertOne({
            nome: nome.trim(),
            login: login.trim(),
            senha: senhaProtegida
        });

        res.redirect(303, "/carros/login");
    } catch (erro) {
        if (erro.code === 11000) {
            return res.status(409).render("cadastro_carros.ejs", {
                erro: "Esse login já está cadastrado."
            });
        }

        next(erro);
    }
});

// Página de login.
app.get("/carros/login", function (req, res) {
    res.render("login_carros.ejs", { erro: "" });
});

// Confere o login e a senha.
app.post("/carros/login", async function (req, res) {
    const { login, senha } = req.body;

    if (
        typeof login !== "string" ||
        typeof senha !== "string" ||
        !login.trim() ||
        !senha
    ) {
        return res.status(400).render("login_carros.ejs", {
            erro: "Preencha o login e a senha."
        });
    }

    const usuario = await usuariosCarros.findOne({
        login: login.trim()
    });

    if (!usuario || !(await bcrypt.compare(senha, usuario.senha))) {
        return res.status(401).render("login_carros.ejs", {
            erro: "Login ou senha incorretos."
        });
    }

    req.session.regenerate(function (erro) {
        if (erro) {
            return res.status(500).send("Erro ao iniciar a sessão.");
        }

        req.session.usuarioCarros = usuario._id.toString();
        res.redirect(303, "/carros/gerenciar");
    });
});

// Lista somente os carros disponíveis para venda.
app.get("/carros", async function (req, res) {
    const lista = await carros.find({
        qtde_disponivel: { $gt: 0 }
    }).toArray();

    res.render("carros.ejs", { carros: lista });
});

// Página de gerenciamento.
app.get("/carros/gerenciar", verificarLogin, async function (req, res) {
    const lista = await carros.find({}).toArray();

    res.render("gerenciar_carros.ejs", { carros: lista });
});

// Create — cadastra um carro.
app.post("/carros/cadastrar", verificarLogin, async function (req, res) {
    const carro = lerCarro(req.body);

    if (!carro) {
        return res.status(400).send(
            "Preencha marca, modelo, ano e quantidade corretamente."
        );
    }

    await carros.insertOne(carro);
    res.redirect(303, "/carros/gerenciar");
});

// Update — atualiza um carro.
app.post(
    "/carros/atualizar/:id",
    verificarLogin,
    verificarIdCarro,
    async function (req, res) {
        const carro = lerCarro(req.body);

        if (!carro) {
            return res.status(400).send(
                "Preencha marca, modelo, ano e quantidade corretamente."
            );
        }

        const resultado = await carros.updateOne(
            { _id: res.locals.idCarro },
            { $set: carro }
        );

        if (resultado.matchedCount === 0) {
            return res.status(404).send("Carro não encontrado.");
        }

        res.redirect(303, "/carros/gerenciar");
    }
);

// Delete — remove um carro.
app.post(
    "/carros/remover/:id",
    verificarLogin,
    verificarIdCarro,
    async function (req, res) {
        const resultado = await carros.deleteOne({
            _id: res.locals.idCarro
        });

        if (resultado.deletedCount === 0) {
            return res.status(404).send("Carro não encontrado.");
        }

        res.redirect(303, "/carros/gerenciar");
    }
);

// Vende uma unidade, impedindo que o estoque fique negativo.
app.post(
    "/carros/vender/:id",
    verificarLogin,
    verificarIdCarro,
    async function (req, res) {
        await carros.updateOne(
            {
                _id: res.locals.idCarro,
                qtde_disponivel: { $gt: 0 }
            },
            {
                $inc: { qtde_disponivel: -1 }
            }
        );

        res.redirect(303, "/carros/gerenciar");
    }
);