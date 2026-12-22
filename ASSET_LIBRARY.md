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
