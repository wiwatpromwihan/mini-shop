export default function ProductCard({ product }) {
    return (
        <div className="card">
            <img src={product.image_url} alt={product.name} />
            <h3>{product.name}</h3>
            <p>{product.description}</p>
            <div className="card-footer">
                <strong>฿{Number(product.price).toLocaleString()}</strong>
                <span>{product.stock > 0 ? `เหลือ ${product.stock} ชิ้น` : 'สินค้าหมด'}</span>
            </div>
        </div>
    );
}