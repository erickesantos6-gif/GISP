const express = require ('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const bd = require('../conexao'); //importa o banco de dados

router.get('/login' , (req,res) => {
    res.render('login' , {
        mensagem: req.query.mensagem || null
    });
});

//rota para o login
router.post('/login', async (req,res) => {
    const {usuario, senha} = req.body;

    try{
        const resultado = await bd.query('SELECT * FROM usuarios WHERE usuario = $1', [usuario]);
        const usuarioSel = resultado.rows[0];
        if(usuarioSel && bcrypt.compareSync(senha, usuarioSel.senha)){
            req.session.user = {
                id_usuario: usuarioSel.id_usuario,
                usuario: usuarioSel.usuario
            };
            res.redirect('/painel');
        } else {
            res.status(401).render('login', { mensagem: 'Usuário ou senha inválido!'});
        }
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro no servidor ao efetuar login.');
    }
});

//rota para cadastro de usuario
router.get('/novo_usuario', (req,res) => {
    res.render('novo_usuario');
});
//rota para salvar os dados de usuario no banco de dados
router.post('/cadastro', async (req, res) => {
    const { usuario, nome, senha } = req.body;

    const saltRounds = 10;
    const senhaCripto = await bcrypt.hash(senha, saltRounds);
    try{
        await bd.query('INSERT INTO usuarios (usuario, nome, senha) VALUES ($1, $2, $3)', [usuario, nome, senhaCripto]);
        res.render('login', { mensagem: 'Usuário criado com sucesso!'});
    } catch (err){
        console.error(err);
        res.status(500).send('Erro ao cadastrar usuário!');
    }
});

//listagem de usuários
router.get('/listar', async (req,res) =>{
    try{
        const mensagem = req.query.mensagem;

        if(!req.session.user || !req.session.user.usuario) {
            const mensagem = 'Você precisa estar logado para acessar esta página.';
            return res.redirect(`/usuarios/login?mensagem=${mensagem}`);
        }

        const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios');
        res.render('usuario', {
            usuarios: resultado.rows,
            mensagem: mensagem
        });
    }catch(err) {
        res.status(500).send('Erro ao listar usuários.')
    }
})


//rota de pesquisa
router.post('/pesquisar', async (req, res) => {
    try{
        const { pesquisa } = req.body;
        const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios WHERE nome ILIKE $1', [`%${pesquisa}%`]);

        res.render('usuario', {
            usuario: resultado.rows,
            mensagem:""
        })
    }catch(err){
        res.status(500).send('Erro no servidor ao listar usuários.')
    }
})
//rota para abrir a pagina de alteração de usuário
router.get('/alterar/:id_usuario', async (req,res) => {
const {id_usuario} = req.params;
try {
     const resultado = await bd.query ('SELECT id_usuario, nome, usuario FROM usuarios WHERE id_usuario = $1', [id_usuario]);
     //verifica se o usuario foi encontrado no banco de dados
     if(resultado.rows.length > 0 ){
        res.render('alterar_usuario', { usuario: resultado.rows[0]})
     } else {
        res.status(404).send('Usuário não encontrado.')
     };
    } catch(err){
    console.error(err);
    res.status(500).send('Erro ao abrir a página de alteração de usuário.');
    }
   
});
//rota para salvar o usuario no banco de dados
router.post('/alterar/:id_usuario', async (req, res) => {
    const { id_usuario } = req.params;
    const { nome, usuario, senha } = req.body;
    try{
        if(senha){
            const saltRounds = 10;
            const senhaCripto = await bcrypt.hash(senha, saltRounds);
            await bd.query('UPDATE usuarios SET nome = $1, usuario =$2, senha = $3 WHERE id_usuario =$4', [nome, usuario, senhaCripto,id_usuario]);
        }else{
            await bd.query('UPDATE usuarios SET nome = $1, usuario =$2 WHERE id_usuario = $3 ', [nome,usuario, id_usuario]);
        }
        //busca todos os usuarios para exibir a listagem atualizada
        const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios');
        const mensagem = 'Usuário alterado com sucesso.';
        res.redirect(`/usuarios/listar?mensagem=${mensagem}`)
    }catch(err){
        console.error(err);
        res.status(500).send('Erro ao alterar usuário.');
    };
});

//rota para deletar usuario
router.post('/excluir/:id_usuario', async (req,res) => {
    const { id_usuario } = req.params;
    try{
        await bd.query('DELETE FROM usuarios WHERE id_usuario = $1', [id_usuario]);
        const mensagem = 'Usuário excluído com sucesso!';
        res.redirect(`/usuarios/listar?=${mensagem}`);
    }catch (err) {
        console.error('Erro ao excluir o usuário', err);
        res.status(500).send('Erro ao excluir o usuário');
    }
});

module.exports = router;