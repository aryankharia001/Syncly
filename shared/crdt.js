const findSubtreeEnd = (doc, insertIndex) => {
    let end = insertIndex;

    while (true) {
        let foundChild = false;

        for (let idx = end+1; idx < doc.length; idx++) {
            if (doc[idx].parentId === doc[end].id) {
                end = findSubtreeEnd(doc, idx);
                foundChild = true;
                break;
            }
        }

        if (!foundChild) break;
    }
    return end;
}

export function applyOperation (currentDoc, op) {
        const newDoc = [...currentDoc];
        const index = newDoc.findIndex((item) => item.id === op.afterId);
        const newCharacter = {
            id: op.id,
            actorId: op.actorId,
            char: op.character,
            parentId: op.afterId,
            deleted: false
        }
        const delIndex = newDoc.findIndex((item) => item.id === op.targetId);
        
        if (op.type === "insert") {
            if (currentDoc.some(node => node.id == op.id)) {
                return currentDoc;
            }

            const parentIndex = newDoc.findIndex(item => item.id === op.afterId);
            let insertIndex = parentIndex+1;
            
            while ( insertIndex < newDoc.length && newDoc[insertIndex].parentId === op.afterId) {
                if (op.id < newDoc[insertIndex].id) {
                    break;
                }
                insertIndex = findSubtreeEnd(newDoc, insertIndex) + 1;
            }

            newDoc.splice(insertIndex,0, newCharacter);
        }
        if (delIndex !== -1 && op.type === "delete") {
            newDoc[delIndex].deleted = true;
        }

        return newDoc;
    }