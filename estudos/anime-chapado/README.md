# Estilo chapado (substitui a imagem do piloto reprovado)
`npm i && node render.js` gera a amostra de 16 s. Regras do que mudou:
- Cor chapada com no máximo uma faixa reta de sombra. Sem brilho, desfoque, luz de borda no corpo nem piso em perspectiva.
- `corta2.py`: cada fala é cortada no silêncio real entre as vizinhas. A margem fixa anterior deixava a primeira sílaba da fala seguinte ("Você-", "E ni-").
- Voz em velocidade normal, ganho fixo por fala, sem bocejo, respiração, vento ou coração. Transcrever a mixagem final antes de entregar.
- Personagens nunca de perfil: só de frente, em três quartos ou de costas (pedido do Sebastião). Mãos da Perita nunca sobre o corpo dos outros.
