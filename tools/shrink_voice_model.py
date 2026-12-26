"""Makes hlas/lili.onnx and hlas/lili.json from the original Piper model: weights in 16 bits, half the size.

python3 tools/shrink_voice_model.py sk_SK-lili-medium.onnx        (pip install onnx numpy)

It was needed once. Run it again only to change the voice.
"""

import json
import pathlib
import sys

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper

VOICE = pathlib.Path(__file__).resolve().parent.parent / "hlas"
SMALL_TENSOR = 256
FLOAT16_LIMIT = 6e4


def shrink(model: onnx.ModelProto) -> None:
    """Stores big tensors as float16; a Cast node in front of the graph turns them back to float32."""
    graph = model.graph
    casts = []
    for tensor in list(graph.initializer):
        if tensor.data_type != TensorProto.FLOAT or np.prod(tensor.dims) <= SMALL_TENSOR:
            continue
        values = numpy_helper.to_array(tensor)
        if np.abs(values).max() > FLOAT16_LIMIT:
            continue
        half = numpy_helper.from_array(values.astype(np.float16), tensor.name + "_h")
        graph.initializer.remove(tensor)
        graph.initializer.append(half)
        name = f"c_{len(casts)}"
        casts.append(helper.make_node("Cast", [half.name], [tensor.name], to=TensorProto.FLOAT, name=name))
    for cast in reversed(casts):
        graph.node.insert(0, cast)


def main(source: str):
    model = onnx.load(source)
    shrink(model)
    onnx.checker.check_model(model)
    onnx.save(model, str(VOICE / "lili.onnx"))

    with open(source + ".json") as file:
        config = json.load(file)
    ids = {phoneme: values[0] for phoneme, values in config["phoneme_id_map"].items()}
    small = {"ids": ids, "rate": config["audio"]["sample_rate"]}
    (VOICE / "lili.json").write_text(json.dumps(small, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1])
