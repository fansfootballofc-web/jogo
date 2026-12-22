# LAST BLOCK — Biblioteca de assets 3D

## Modelos integrados por carregamento GLB

Os arquivos abaixo são carregados de forma assíncrona. Se um servidor externo falhar, o jogo mantém os modelos procedurais existentes e continua iniciando.

| Asset | Origem | Licença informada pela fonte |
|---|---|---|
| Green City Car | https://mint.gg/free-3d-models/green-city-car | CC0 1.0 |
| Green Compact Crossover SUV | https://mint.gg/free-3d-models/green-compact-crossover-suv | CC0 1.0 |
| Green Crossover SUV | https://mint.gg/free-3d-models/green-crossover-suv | CC0 1.0 |
| Green Electric Hatchback | https://mint.gg/free-3d-models/green-electric-hatchback | CC0 1.0 |
| Green Electric SUV | https://mint.gg/free-3d-models/green-electric-suv | CC0 1.0 |
| Green Garbage Truck | https://mint.gg/free-3d-models/green-garbage-truck | CC0 1.0 |
| Traffic Cone (LOD0) | https://tevy.dev/models/traffic-cone | CC0 1.0 |

## Personagens e animações — fontes para próximas integrações

- Quaternius Universal Base Characters: https://quaternius.com/packs/universalbasecharacters.html — CC0; 6 personagens humanoides rigados, glTF/FBX.
- Quaternius Universal Animation Library: https://quaternius.com/packs/universalanimationlibrary.html — CC0; 120+ animações humanoides.
- Vinish Dev Character Animations: https://vinish.dev/free-3d-models/character-animations — CC BY 4.0; 2 personagens rigados e 36 animações.

## Notas técnicas

- Modelos externos são carregados pelo GLTFLoader do Three.js 0.160.
- Os veículos são escalados automaticamente para dimensões aproximadas de trânsito urbano.
- Os cones são posicionados em pontos de obras e bordas de vias.
- A versão atual ainda depende de disponibilidade de rede para os modelos hospedados externamente. A próxima etapa ideal é espelhar os arquivos GLB licenciados dentro de `assets/3d/` para tornar a biblioteca independente de terceiros.

## Personagens externos já integrados

Os quatro modelos abaixo são carregados como GLB rigado; todos são publicados pela Grab3D sob CC0 1.0, inclusive para uso comercial. O jogo clona o esqueleto para cada NPC, reaproveita a geometria dos modelos-base e usa as animações incluídas.

| Uso no jogo | Modelo | Arquivo GLB rigado | Fonte |
|---|---|---|---|
| Alvos e operadores táticos | Soldier (camuflagem digital, capacete e colete) | https://grab3d.com/dl/soldier-rigged/soldier-rigged.glb | https://grab3d.com/models/characters/soldier/ |
| Alvos e operadores táticos | Female Soldier (uniforme oliva e colete) | https://grab3d.com/dl/female-soldier-rigged/female-soldier-rigged.glb | https://grab3d.com/models/characters/female-soldier/ |
| Pedestres civis | Man in T-Shirt and Jeans | https://grab3d.com/dl/man-in-t-shirt-rigged/man-in-t-shirt-rigged.glb | https://grab3d.com/models/characters/man-in-t-shirt/ |
| Pedestres civis | Woman in Knit Sweater and Jeans | https://grab3d.com/dl/woman-in-sweater-rigged/woman-in-sweater-rigged.glb | https://grab3d.com/models/characters/woman-in-sweater/ |

Os modelos de soldado têm animações de caminhada e corrida; os civis também incluem ciclos walk/run. Os NPCs civis usam o ciclo de caminhada enquanto percorrem suas rotas. Sombras dinâmicas dos meshes dos personagens externos ficam desativadas para reduzir o custo de renderização em GPUs integradas.

## Civis humanos com rostos e expressões faciais

- Microsoft Rocketbox Avatar Library, via projeto Avatar Studio: https://github.com/memoriesrohit/avatar-studio
- Modelos usados: Andre, Carlos, Emma e Priya (arquivos GLB em `models/`).
- Licença: MIT para os modelos derivados e animações Rocketbox; o projeto de integração também inclui avisos de terceiros.
- Cada personagem tem rig humanoide, 52 blendshapes ARKit, piscadas e animações mocap, incluindo Idle e Walk.
- No jogo, os pedestres alternam entre quatro aparências em vez de repetir somente dois modelos. O código aplica piscadas, microexpressões e pequenos movimentos dos olhos/cabeça.
- Os GLBs são carregados diretamente do repositório público de origem e clonados por esqueleto para compartilhar geometrias e materiais entre instâncias.
