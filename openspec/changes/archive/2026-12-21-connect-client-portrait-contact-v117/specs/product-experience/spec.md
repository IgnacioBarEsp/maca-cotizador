## ADDED Requirements

### Requirement: Keep client portraits private and contact channels explicit

La ficha SHALL permitir gestionar y recuperar un retrato privado. Contactar SHALL abrir solo un destino específico autorizado por la acción de la florista y los datos confirmados en la ficha.

#### Scenario: Edit and recover a private portrait

- **WHEN** la florista añade, reemplaza o retira un retrato en Editar ficha
- **THEN** la edición conserva las iniciales o foto, permite Deshacer y guarda el resultado bajo la misma clienta

#### Scenario: Keep portraits private through storage and restore

- **WHEN** se publica la vitrina, se abre Seguimiento o se exporta la copia mensual
- **THEN** esas superficies omiten la identidad y el archivo de retrato. La restauración diaria autorizada conserva ambos durante la ventana de retención

#### Scenario: Contact the client through a valid channel

- **WHEN** la florista elige un destino con datos confirmados en la hoja
- **THEN** se abre ese destino y al volver el foco regresa a Contactar. Un dato ausente no genera enlace
