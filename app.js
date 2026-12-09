const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const bd = require('./conexao');


require('dotenv').config();

const rota_usuario = require('./routes/usuarios'); //importa a rota
const rota_categoria = require('./routes/categorias'); //importa a rota
const rota_produto = require('./routes/produtos');
const rota_movimentacao = require('./routes/movimentacoes');
const rota_painel = require('./routes/painel');
const expressLayouts = require('express-ejs-layouts'); //usar o layout em todas as paginas
const app = express();
const port = 3000;
app.use(expressLayouts);
app.set('layout', 'layouts/principal');
app.set('view engine', 'ejs');
app.use(express.static('public')); // pasta dos arquivos estaticos
app.use(express.json()); //utilizar dados em formato json
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', 1);
app.use(session({
store: new PgStore({ pool: bd, tableName: 'session',
pruneSessionInterval: false }),
secret: process.env.SESSION_KEY,
resave: false,
saveUninitialized: false,
cookie: {
maxAge: 900000,
httpOnly: true,
sameSite: 'lax',
secure: process.env.VERCEL === '1'
}
}));
app.use((req, res, next) => {
res.locals.usuarioLogado = req.session.user || null;
next();
});
app.use('/usuarios', rota_usuario);
app.use('/categorias', rota_categoria);
app.use('/produtos', rota_produto);
app.use('/movimentacoes', rota_movimentacao);
app.use('/painel', rota_painel);

app.get('/logout', (req,res) => {
    req.session.destroy(err => {
        if(err){
            return res.send('Erro ao encerrar a sessão.')
        }
        res.redirect(`/usuarios/login`);
    })
});

app.get('/', (req,res) => {
    if (req.session.user) {
        res.redirect('/painel')
    }else {
        res.render('index', {
            mensagem: ''
        });
    }
});

if (!process.env.VERCEL) {
app.listen(port, () => {

2

console.log(`Servidor executando em: http://localhost:${port}` );
});
}
module.exports = app;
