const API_URL = '/api';

async function importarContatos() {
    const fileInput = document.getElementById('csvFile');
    if (!fileInput.files[0]) {
        alert('Selecione um arquivo CSV');
        return;
    }

    const formData = new FormData();
    formData.append('csv', fileInput.files[0]);

    try {
        const response = await fetch(`${API_URL}/contatos/importar`, {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        document.getElementById('contatosResult').innerHTML = 
            `<p>✓ ${data.importados} contatos importados</p>`;
        listarContatos();
    } catch (error) {
        alert('Erro ao importar: ' + error.message);
    }
}

async function listarContatos() {
    try {
        const response = await fetch(`${API_URL}/contatos`);
        const contatos = await response.json();
        
        let html = '<table><tr><th>ID</th><th>Nome</th><th>Telefone</th></tr>';
        contatos.forEach(c => {
            html += `<tr><td>${c.id}</td><td>${c.nome}</td><td>${c.telefone}</td></tr>`;
        });
        html += '</table>';
        
        document.getElementById('contatosResult').innerHTML = html;
        
        const select = document.getElementById('contatosSelect');
        select.innerHTML = contatos.map(c => 
            `<option value="${c.id}">${c.nome} - ${c.telefone}</option>`
        ).join('');
    } catch (error) {
        alert('Erro ao listar contatos: ' + error.message);
    }
}

async function criarCampanha() {
    const nome = document.getElementById('campanhaNome').value;
    const mensagem = document.getElementById('campanhaMensagem').value;
    const delay_min = parseInt(document.getElementById('campanhaDelayMin').value);
    const delay_max = parseInt(document.getElementById('campanhaDelayMax').value);

    if (!nome || !mensagem || !delay_min || !delay_max) {
        alert('Preencha todos os campos');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/campanhas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, mensagem, delay_min, delay_max })
        });
        const data = await response.json();
        alert('Campanha criada com sucesso!');
        listarCampanhas();
    } catch (error) {
        alert('Erro ao criar campanha: ' + error.message);
    }
}

async function listarCampanhas() {
    try {
        const response = await fetch(`${API_URL}/campanhas`);
        const campanhas = await response.json();
        
        let html = '<table><tr><th>ID</th><th>Nome</th><th>Delay</th><th>Ação</th></tr>';
        campanhas.forEach(c => {
            html += `<tr>
                <td>${c.id}</td>
                <td>${c.nome}</td>
                <td>${c.delay_min}-${c.delay_max}s</td>
                <td><button onclick="dispararCampanha(${c.id})">Disparar</button></td>
            </tr>`;
        });
        html += '</table>';
        
        document.getElementById('campanhasResult').innerHTML = html;
    } catch (error) {
        alert('Erro ao listar campanhas: ' + error.message);
    }
}

async function dispararCampanha(id) {
    const select = document.getElementById('contatosSelect');
    const contatos_ids = Array.from(select.selectedOptions).map(o => parseInt(o.value));
    
    if (contatos_ids.length === 0) {
        alert('Selecione pelo menos um contato');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/campanhas/${id}/disparar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contatos_ids })
        });
        const data = await response.json();
        alert(`Campanha agendada! ${data.total_envios} envios`);
        listarFila();
    } catch (error) {
        alert('Erro ao disparar campanha: ' + error.message);
    }
}

function adicionarEtapa() {
    const container = document.getElementById('etapasContainer');
    const num = container.children.length + 1;
    const div = document.createElement('div');
    div.className = 'etapa';
    div.innerHTML = `
        <input type="text" class="etapaMensagem" placeholder="Mensagem da etapa ${num}">
        <input type="number" class="etapaDelay" placeholder="Delay em minutos">
    `;
    container.appendChild(div);
}

async function criarFluxo() {
    const nome = document.getElementById('fluxoNome').value;
    const descricao = document.getElementById('fluxoDescricao').value;
    
    const etapas = [];
    const mensagens = document.querySelectorAll('.etapaMensagem');
    const delays = document.querySelectorAll('.etapaDelay');
    
    for (let i = 0; i < mensagens.length; i++) {
        if (mensagens[i].value && delays[i].value) {
            etapas.push({
                mensagem: mensagens[i].value,
                delay_minutos: parseInt(delays[i].value)
            });
        }
    }

    if (!nome || etapas.length === 0) {
        alert('Preencha o nome e pelo menos uma etapa');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/fluxos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, descricao, etapas })
        });
        const data = await response.json();
        alert('Fluxo criado com sucesso!');
        listarFluxos();
    } catch (error) {
        alert('Erro ao criar fluxo: ' + error.message);
    }
}

async function listarFluxos() {
    try {
        const response = await fetch(`${API_URL}/fluxos`);
        const fluxos = await response.json();
        
        let html = '<table><tr><th>ID</th><th>Nome</th><th>Status</th></tr>';
        fluxos.forEach(f => {
            html += `<tr><td>${f.id}</td><td>${f.nome}</td><td>${f.status}</td></tr>`;
        });
        html += '</table>';
        
        document.getElementById('fluxosResult').innerHTML = html;
        
        const select = document.getElementById('fluxoSelect');
        select.innerHTML = fluxos.map(f => 
            `<option value="${f.id}">${f.nome}</option>`
        ).join('');
    } catch (error) {
        alert('Erro ao listar fluxos: ' + error.message);
    }
}

async function adicionarContatosFluxo() {
    const fluxoId = document.getElementById('fluxoSelect').value;
    const select = document.getElementById('contatosSelect');
    const contatos_ids = Array.from(select.selectedOptions).map(o => parseInt(o.value));
    
    if (!fluxoId || contatos_ids.length === 0) {
        alert('Selecione um fluxo e pelo menos um contato');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/fluxos/${fluxoId}/adicionar-contatos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contatos_ids })
        });
        const data = await response.json();
        alert(`${data.total_adicionados} contatos adicionados ao fluxo!`);
        listarFila();
    } catch (error) {
        alert('Erro ao adicionar contatos: ' + error.message);
    }
}

async function listarFila() {
    try {
        const response = await fetch(`${API_URL}/contatos`);
        const result = await response.json();
        
        let html = '<p>Fila de envio atualizada</p>';
        document.getElementById('filaResult').innerHTML = html;
    } catch (error) {
        alert('Erro ao listar fila: ' + error.message);
    }
}

window.onload = () => {
    listarContatos();
    listarCampanhas();
    listarFluxos();
};
